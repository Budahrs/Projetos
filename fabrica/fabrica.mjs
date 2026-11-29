// Fábrica (pilar de construção): projetos, Project DNA, dependências versionadas e construção.
//
//   listar
//   novo <slug> --nome N --autor "Nome" --descricao D [--tipo programa|modulo|biblioteca] [--licenca L] [--interface]
//   usar <projeto> <tipo/programa/id@faixa> --motivo M [--relacao reutiliza|depende_de]   (Hefestus Primeiro)
//   travar [projeto]        grava projeto.lock.json (versão + hash de cada dependência)
//   verificar [projeto]     contrato, dependências, lock, DNA, arquivos declarados
//   dna [projeto]           refaz só a Visão Atual do DNA.md (o resto é escrito por pessoas)
//   construir <projeto>     exporta a interface .hefestus como programa (exportador do Hefestus)
//   sugerir <projeto> [texto]   Hefestus Primeiro automático: peças do catálogo que parecem servir
//   montar <projeto> <passos.json>  aplica um lote na interface e mostra o que ficou pendente
//   status <projeto>        onde o projeto está e qual o próximo passo
//
// <projeto> aceita o id (prj-x), o slug (x) ou a pasta. Sem projeto: todos.
// Para sincronizar tudo de uma vez (catálogo, locks, DNAs) use npm run sincronizar (distribuicao.mjs).
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { RAIZ, lerJSON, gravarJSON, exigir, validar, projetos, rel } from "../contratos/contratos.mjs";
import { catalogo as lerCatalogo, resolver, buscar } from "../hefestus/ferramentas/catalogo.mjs";
import { lerRef } from "../hefestus/js/nucleo/armazem.js";

const CLI_HEFESTUS = "hefestus/ferramentas/hefestus-cli.mjs";
export const INI = "<!-- dna-atual:inicio -->", FIM = "<!-- dna-atual:fim -->";
export const SECOES_HUMANAS = ["## Visão Pretendida", "## Visão Reconstruída", "## Requisitos e identidade", "## Decisões"];
const IGNORAR = new Set(["node_modules", ".git", "dist", "target", "saida", "programas", ".fenix"]);

/** Acha um projeto por id, slug ou pasta. */
export function acharProjeto(raiz, chave) {
  const todos = projetos(raiz);
  const k = String(chave ?? "").replace(/\/$/, "");
  const p = todos.find(x => x.projeto.id === k || x.projeto.id === `prj-${k}` || x.rel === k);
  if (!p) throw new Error(`projeto não encontrado: ${chave} (veja: fabrica listar)`);
  return p;
}
const alvo = (raiz, chave) => (chave ? [acharProjeto(raiz, chave)] : projetos(raiz));

/** Arquivos do projeto: os versionados no Git (estável entre máquinas) ou, sem Git, a pasta toda. */
function arquivosDe(raiz, pasta) {
  try {
    const saida = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", rel(raiz, pasta) || "."], { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const lista = saida.split("\0").filter(Boolean).filter(f => existsSync(join(raiz, f)));
    if (lista.length) return lista;
  } catch { /* sem Git: varre a pasta */ }
  const lista = [];
  const andar = d => { for (const n of readdirSync(d)) { if (IGNORAR.has(n)) continue; const c = join(d, n); statSync(c).isDirectory() ? andar(c) : lista.push(rel(raiz, c)); } };
  andar(pasta);
  return lista.sort();
}

export function modeloDNA(projeto) {
  return [
    "---", `id: "${projeto.id}"`, 'tipo: "project-dna-3v"', `projeto: "${projeto.nome}"`, "---", "",
    `# DNA 3V — ${projeto.nome}`, "",
    "## Visão Atual", "", INI, "_Gerada por `npm run fabrica -- dna`._", FIM, "",
    "## Visão Pretendida", "", projeto.descricao, "",
    "## Visão Reconstruída", "", "_Escrita por pessoas (ou por IA com revisão). Nunca gerada nem sobrescrita._", "",
    "## Requisitos e identidade", "", "_Requisitos, público, identidade visual e o que não pode mudar._", "",
    "## Decisões", "", "| Data | Decisão | Motivo |", "| --- | --- | --- |", "",
  ].join("\n");
}

export function novoProjeto(raiz, slug, { nome, autor, descricao, tipo = "programa", licenca = "Apache-2.0", interface: comInterface = false } = {}) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? "")) throw new Error("slug em kebab-case: letras minúsculas, números e hífens (ex.: gestor-sprites)");
  if (!nome || !autor || !descricao) throw new Error('informe --nome, --autor e --descricao');
  const pasta = join(raiz, "fabrica", "projetos", slug);
  if (existsSync(pasta)) throw new Error(`já existe: ${rel(raiz, pasta)}`);
  const projeto = exigir("projeto", {
    formato: "distribuicao.projeto", versaoFormato: 1, id: `prj-${slug}`, nome, versao: "0.1.0", tipo, descricao,
    autoria: { autores: [autor], licenca }, dependencias: [], capacidades: [],
  }, "projeto");
  mkdirSync(pasta, { recursive: true });
  if (comInterface) {
    execFileSync(process.execPath, [join(raiz, CLI_HEFESTUS), "novo", join(pasta, "interface.hefestus"), "--nome", nome], { stdio: "ignore" });
    projeto.interface = "interface.hefestus";
  }
  gravarJSON(join(pasta, "projeto.json"), projeto);
  writeFileSync(join(pasta, "DNA.md"), modeloDNA(projeto));
  return { pasta: rel(raiz, pasta), projeto };
}

/** Hefestus Primeiro: registra o uso de uma peça que já existe no catálogo e trava a versão. */
export async function usar(raiz, chave, ref, { motivo, relacao = "reutiliza", catalogo } = {}) {
  if (!motivo) throw new Error("diga por que usa a peça: --motivo");
  const p = acharProjeto(raiz, chave);
  const cat = catalogo ?? await lerCatalogo(raiz);
  const peca = resolver(cat, ref);
  if (!peca) throw new Error(`nada no catálogo atende ${ref} (procure com: catalogo buscar)`);
  if (p.projeto.dependencias.some(d => d.ref === ref)) return { projeto: p.projeto.id, peca: peca.chave, acao: "ja-usava" };
  p.projeto.dependencias.push({ ref, relacao, motivo });
  gravarJSON(join(p.pasta, "projeto.json"), exigir("projeto", p.projeto, p.rel));
  travar(raiz, p, cat);
  return { projeto: p.projeto.id, peca: peca.chave, acao: "adicionada" };
}

export function travar(raiz, p, catalogo) {
  const dependencias = p.projeto.dependencias.map(d => {
    const peca = resolver(catalogo, d.ref);
    if (!peca) throw new Error(`${p.projeto.id}: ${d.ref} não está no catálogo`);
    return { ref: d.ref, chave: peca.chave, versao: peca.versao, hash: peca.hash };
  });
  const lock = exigir("lock", { formato: "distribuicao.lock", versaoFormato: 1, projeto: p.projeto.id, dependencias }, `${p.rel}/projeto.lock.json`);
  const arq = join(p.pasta, "projeto.lock.json");
  if (!existsSync(arq) || readFileSync(arq, "utf8") !== JSON.stringify(lock, null, 2) + "\n") gravarJSON(arq, lock); // só grava se mudou
  return lock;
}

/** {erros, avisos} de um projeto. Erros: contrato e integridade. Avisos: o que merece atenção. */
export function verificarProjeto(raiz, p, catalogo) {
  const erros = [...validar("projeto", p.projeto, `${p.rel}/projeto.json`)], avisos = [];
  if (erros.length) return { erros, avisos };
  const esperado = p.rel.startsWith("fabrica/projetos/") ? `prj-${p.rel.split("/").at(-1)}` : `prj-${p.rel}`;
  if (p.projeto.id !== esperado) erros.push(`${p.rel}: id ${p.projeto.id} não confere com a pasta (esperado ${esperado})`);
  for (const d of p.projeto.dependencias) if (!resolver(catalogo, d.ref)) erros.push(`${p.rel}: dependência ${d.ref} não está no catálogo`);
  const arqLock = join(p.pasta, "projeto.lock.json");
  if (p.projeto.dependencias.length && !existsSync(arqLock)) erros.push(`${p.rel}: falta projeto.lock.json (rode fabrica travar)`);
  if (existsSync(arqLock)) {
    const lock = lerJSON(arqLock);
    erros.push(...validar("lock", lock, `${p.rel}/projeto.lock.json`));
    for (const d of p.projeto.dependencias) {
      const l = lock.dependencias?.find(x => x.ref === d.ref), peca = resolver(catalogo, d.ref);
      if (!l) erros.push(`${p.rel}: ${d.ref} fora do lock (rode fabrica travar)`);
      else if (peca && (l.hash !== peca.hash || l.versao !== peca.versao)) avisos.push(`${p.rel}: ${d.ref} travado em ${l.versao}; o catálogo agora tem ${peca.versao}${l.hash !== peca.hash && l.versao === peca.versao ? " com outro conteúdo" : ""} (rode fabrica travar)`);
    }
    for (const l of lock.dependencias ?? []) if (!p.projeto.dependencias.some(d => d.ref === l.ref)) avisos.push(`${p.rel}: lock tem ${l.ref}, que não é mais dependência`);
  }
  const dna = join(p.pasta, "DNA.md");
  if (!existsSync(dna)) erros.push(`${p.rel}: falta DNA.md`);
  else {
    const t = readFileSync(dna, "utf8");
    if (!t.includes(INI) || !t.includes(FIM)) erros.push(`${p.rel}/DNA.md: faltam os marcadores da Visão Atual`);
    for (const s of SECOES_HUMANAS) if (!t.includes(s)) avisos.push(`${p.rel}/DNA.md: falta a seção "${s.slice(3)}"`);
  }
  for (const [rotulo, arq] of [["interface", p.projeto.interface], ["manifesto", p.projeto.manifesto], ...p.projeto.capacidades.map(c => [`capacidade ${c.id}`, c.arquivo])])
    if (arq && !existsSync(join(p.pasta, arq))) erros.push(`${p.rel}: ${rotulo} aponta para ${arq}, que não existe`);
  if (!p.projeto.dependencias.length && !p.projeto.capacidades.length) avisos.push(`${p.rel}: nenhuma dependência nem capacidade declarada (o catálogo não sabe o que o projeto usa ou oferece)`);
  return { erros, avisos };
}

/** Texto da Visão Atual. Sem data: o mesmo estado gera o mesmo texto. */
export function visaoAtual(raiz, p, catalogo) {
  // O próprio DNA.md fica fora da contagem: senão reescrevê-lo mudaria o número e o texto nunca se estabilizaria.
  const arqs = arquivosDe(raiz, p.pasta).filter(f => f !== `${p.rel}/DNA.md`);
  const bytes = arqs.reduce((s, f) => s + statSync(join(raiz, f)).size, 0);
  const testes = arqs.filter(f => /(\.test\.(mjs|js|ts|cjs)|(^|\/)test_[^/]+\.py)$/.test(f)).length;
  const { erros, avisos } = verificarProjeto(raiz, p, catalogo);
  const lock = existsSync(join(p.pasta, "projeto.lock.json")) ? lerJSON(join(p.pasta, "projeto.lock.json")) : { dependencias: [] };
  const slug = p.projeto.id.replace(/^prj-/, "");
  const L = [
    "_Gerada por `npm run fabrica -- dna`. Não edite este bloco: ele é refeito a cada execução._", "",
    `- **Id:** \`${p.projeto.id}\` · **versão** ${p.projeto.versao} · **tipo** ${p.projeto.tipo}`,
    `- **Autoria:** ${p.projeto.autoria.autores.join(", ")} · licença ${p.projeto.autoria.licenca}${p.projeto.autoria.origem?.repositorio ? ` · origem ${p.projeto.autoria.origem.repositorio}` : ""}`,
    `- **Arquivos versionados:** ${arqs.length} (${(bytes / 1024).toFixed(0)} KB) · **arquivos de teste:** ${testes}`,
    `- **Reutilização:** ${p.projeto.dependencias.length} peça(s) do catálogo usada(s) · ${p.projeto.capacidades.length} capacidade(s) oferecida(s)`,
    `- **Verificação:** ${erros.length} erro(s), ${avisos.length} aviso(s)`,
  ];
  if (p.projeto.dependencias.length) {
    L.push("", "| Usa | Relação | Travado em | Motivo |", "| --- | --- | --- | --- |");
    for (const d of p.projeto.dependencias) L.push(`| \`${d.ref}\` | ${d.relacao} | ${lock.dependencias.find(x => x.ref === d.ref)?.versao ?? "—"} | ${d.motivo} |`);
  }
  if (p.projeto.capacidades.length) {
    L.push("", "| Oferece | Versão | Usada por |", "| --- | --- | --- |");
    for (const c of p.projeto.capacidades) {
      const peca = catalogo.pecas.find(x => x.chave === `capacidade/${slug}/${c.id}@${c.versao}`);
      L.push(`| \`capacidade/${slug}/${c.id}\` — ${c.descricao} | ${c.versao} | ${peca?.consumidores.join(", ") || "—"} |`);
    }
  }
  if (erros.length || avisos.length) L.push("", ...erros.map(e => `- ⛔ ${e}`), ...avisos.map(a => `- ⚠️ ${a}`));
  return L.join("\n");
}

/** Refaz só o bloco da Visão Atual; o resto do DNA.md fica como está. */
export function atualizarDNA(raiz, p, catalogo) {
  const arq = join(p.pasta, "DNA.md");
  const texto = existsSync(arq) ? readFileSync(arq, "utf8") : modeloDNA(p.projeto);
  const i = texto.indexOf(INI), f = texto.indexOf(FIM);
  if (i < 0 || f < i) throw new Error(`${p.rel}/DNA.md sem os marcadores ${INI} … ${FIM}; nada foi alterado`);
  const novo = texto.slice(0, i + INI.length) + "\n" + visaoAtual(raiz, p, catalogo) + "\n" + texto.slice(f);
  if (novo !== texto) writeFileSync(arq, novo);
  return novo !== texto;
}

export function construir(raiz, chave) {
  const p = acharProjeto(raiz, chave);
  if (!p.projeto.interface) throw new Error(`${p.projeto.id} não declara interface (.hefestus) no projeto.json`);
  const slug = p.projeto.id.replace(/^prj-/, "");
  const saida = execFileSync(process.execPath, [join(raiz, CLI_HEFESTUS), "exportar-programa", join(p.pasta, p.projeto.interface),
    "--nome", slug, "--versao", p.projeto.versao, "--pasta", join(p.pasta, "saida", slug)], { encoding: "utf8" });
  return JSON.parse(saida);
}

/**
 * Hefestus Primeiro, automático: busca no catálogo pelo texto (ou pelo nome e descrição do projeto)
 * e tira o que o projeto já usa ou ele mesmo oferece.
 */
export function sugerir(raiz, chave, catalogo, texto) {
  const p = acharProjeto(raiz, chave);
  const slug = p.projeto.id.replace(/^prj-/, "");
  const usadas = new Set(p.projeto.dependencias.map(d => { const r = lerRef(d.ref); return `${r.tipo}/${r.programa}/${r.id}`; }));
  return buscar(catalogo, texto || `${p.projeto.nome} ${p.projeto.descricao}`, { n: 30 })
    .filter(s => { const r = lerRef(s.ref); return !usadas.has(`${r.tipo}/${r.programa}/${r.id}`) && r.programa !== slug; })
    .slice(0, 8);
}

const cliHefestus = (raiz, args) => JSON.parse(execFileSync(process.execPath, [join(raiz, CLI_HEFESTUS), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));

/** Ligações da interface: quantos comandos fazem algo e quais ainda estão pendentes. */
export function ligacoes(raiz, p) {
  if (!p.projeto.interface) return null;
  const r = cliHefestus(raiz, ["ligacoes", join(p.pasta, p.projeto.interface)]);
  return { total: r.total, ligados: r.ligados, pendentes: (r.pendentes ?? []).map(x => x.rotulo ?? x.sinal) };
}

/** Aplica um lote (lista de {ferramenta, args}) na interface do projeto. Tudo ou nada, como no Hefestus. */
export function montar(raiz, chave, passos) {
  const p = acharProjeto(raiz, chave);
  if (!p.projeto.interface) throw new Error(`${p.projeto.id} não tem interface; crie com fabrica novo --interface ou declare "interface" no projeto.json`);
  if (!existsSync(passos)) throw new Error(`arquivo de passos não encontrado: ${passos}`);
  let r;
  try { r = cliHefestus(raiz, ["lote", join(p.pasta, p.projeto.interface), resolve(passos)]); }
  catch (e) { const saida = String(e.stdout ?? ""); throw new Error(`o lote falhou e nada foi gravado${saida ? `: ${saida.slice(0, 400)}` : ""}`); }
  return { projeto: p.projeto.id, passos: r.resultados?.length ?? 0, ok: r.ok, ligacoes: ligacoes(raiz, p) };
}

/** Onde o projeto está e o que fazer agora, na ordem do fluxo. */
export function status(raiz, chave, catalogo) {
  const p = acharProjeto(raiz, chave);
  const v = verificarProjeto(raiz, p, catalogo);
  const lig = v.erros.length ? null : ligacoes(raiz, p);
  const sugestoes = sugerir(raiz, chave, catalogo);
  const slug = p.projeto.id.replace(/^prj-/, "");
  const desatualizado = v.avisos.some(a => a.includes("rode fabrica travar")) || v.erros.some(e => e.includes("fora do lock") || e.includes("falta projeto.lock"));
  const proximo =
    v.erros.some(e => !e.includes("fora do lock") && !e.includes("falta projeto.lock")) ? `corrija os erros (${v.erros.length})` :
    desatualizado ? "npm run sincronizar" :
    !p.projeto.dependencias.length && !p.projeto.capacidades.length && sugestoes.length ? `veja o que reaproveitar: npm run fabrica -- sugerir ${slug}` :
    lig?.pendentes.length ? `ligue os comandos pendentes (${lig.pendentes.join(", ")}): ligacoes/<programa>.json ou um motor` :
    p.projeto.interface ? `npm run fabrica -- construir ${slug}` :
    p.projeto.capacidades.length ? "em dia: nada pendente" :
    "declare o que o projeto oferece em capacidades e rode npm run sincronizar";
  return {
    projeto: p.projeto.id, nome: p.projeto.nome, versao: p.projeto.versao, pasta: p.rel,
    usa: p.projeto.dependencias.map(d => d.ref), oferece: p.projeto.capacidades.map(c => `capacidade/${slug}/${c.id}@${c.versao}`),
    ligacoes: lig, erros: v.erros, avisos: v.avisos, sugestoes: sugestoes.slice(0, 3).map(s => s.ref), proximo,
  };
}

// ---------------------------------------------------------------- linha de comando
function opcoes(args) {
  const o = { _: [] };
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) { o._.push(args[i]); continue; }
    const k = args[i].slice(2), v = args[i + 1];
    if (v === undefined || v.startsWith("--")) o[k] = true; else { o[k] = v; i++; }
  }
  return o;
}

async function principal([comando, ...args]) {
  const o = opcoes(args), raiz = RAIZ;
  const mostrar = v => console.log(JSON.stringify(v, null, 2));
  switch (comando) {
    case "listar":
      mostrar({ ok: true, projetos: projetos(raiz).map(p => ({ id: p.projeto.id, nome: p.projeto.nome, versao: p.projeto.versao, tipo: p.projeto.tipo, pasta: p.rel, dependencias: p.projeto.dependencias.length, capacidades: p.projeto.capacidades.length })) });
      return 0;
    case "novo": {
      const r = novoProjeto(raiz, o._[0], o);
      const sugestoes = sugerir(raiz, o._[0], await lerCatalogo(raiz), typeof o.precisa === "string" ? o.precisa : undefined);
      mostrar({ ok: true, pasta: r.pasta, id: r.projeto.id,
        hefestusPrimeiro: sugestoes.length ? { mensagem: "Já existe algo parecido no catálogo. Reaproveite antes de criar:", sugestoes } : { mensagem: "Nada parecido no catálogo: o que criar, declare como capacidade." },
        proximo: [`npm run fabrica -- usar ${o._[0]} <ref> --motivo "…"`, ...(r.projeto.interface ? [`npm run fabrica -- montar ${o._[0]} passos.json`] : []), "npm run sincronizar", `npm run fabrica -- status ${o._[0]}`] });
      return 0;
    }
    case "sugerir":
      mostrar({ ok: true, sugestoes: sugerir(raiz, o._[0], await lerCatalogo(raiz), o._.slice(1).join(" ")), dica: `npm run fabrica -- usar ${o._[0]} <ref> --motivo "…"` });
      return 0;
    case "montar":
      mostrar(montar(raiz, o._[0], o._[1]));
      return 0;
    case "status": {
      const cat = await lerCatalogo(raiz);
      mostrar(o._[0] ? status(raiz, o._[0], cat) : projetos(raiz).map(p => { const s = status(raiz, p.projeto.id, cat); return { projeto: s.projeto, erros: s.erros.length, avisos: s.avisos.length, proximo: s.proximo }; }));
      return 0;
    }
    case "usar":
      mostrar({ ok: true, ...await usar(raiz, o._[0], o._[1], { motivo: o.motivo, relacao: o.relacao }) });
      return 0;
    case "travar": {
      const cat = await lerCatalogo(raiz);
      mostrar({ ok: true, travados: alvo(raiz, o._[0]).map(p => ({ projeto: p.projeto.id, dependencias: travar(raiz, p, cat).dependencias.length })) });
      return 0;
    }
    case "verificar": {
      const cat = await lerCatalogo(raiz);
      const r = alvo(raiz, o._[0]).map(p => ({ projeto: p.projeto.id, ...verificarProjeto(raiz, p, cat) }));
      mostrar({ ok: r.every(x => !x.erros.length), resultados: r });
      return r.every(x => !x.erros.length) ? 0 : 1;
    }
    case "dna": {
      const cat = await lerCatalogo(raiz);
      mostrar({ ok: true, atualizados: alvo(raiz, o._[0]).filter(p => atualizarDNA(raiz, p, cat)).map(p => `${p.rel}/DNA.md`) });
      return 0;
    }
    case "construir":
      mostrar(construir(raiz, o._[0]));
      return 0;
    default:
      console.log("Comandos: listar | status [projeto] | novo <slug> --nome --autor --descricao [--precisa T] [--tipo] [--licenca] [--interface] | sugerir <projeto> [texto] | usar <projeto> <ref> --motivo M | montar <projeto> <passos.json> | travar [projeto] | verificar [projeto] | dna [projeto] | construir <projeto>");
      return comando ? 1 : 0;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  principal(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(`erro: ${e.message}`); process.exit(1); });
