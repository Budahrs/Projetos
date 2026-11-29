// Fênix (pilar de higiene): autoauditoria, redundâncias, obsoletos e recuperação. Nunca apaga.
//
//   auditar [--json] [--saida arquivo] [--estrito]
//       Contratos, integridade (catálogo, peças, locks), duplicatas exatas, candidatos a obsoletos,
//       versões antigas sem uso, portabilidade (caminhos de máquina, pastas fora do repositório), autoria.
//       Só informa. Com --estrito (CI), sai com 1 se houver ERRO; avisos nunca reprovam.
//   arquivar <caminho> --motivo M     move para .fenix/arquivo/<id>/ e registra hash e motivo
//   restaurar <id|caminho>            devolve ao lugar original, conferindo o hash
//   arquivados                        lista o que está guardado
import { existsSync, readFileSync, writeFileSync, appendFileSync, mkdirSync, renameSync, statSync, readdirSync } from "node:fs";
import { join, resolve, dirname, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { RAIZ, lerJSON, validar, projetos, distribuicao, rel, sha256 } from "../contratos/contratos.mjs";
import { gerarCatalogo, ARQUIVO_CATALOGO } from "../hefestus/ferramentas/catalogo.mjs";
import { verificarProjeto } from "../fabrica/fabrica.mjs";
import { validarPeca } from "../hefestus/ferramentas/banco-peca.mjs";
import { compararVersoes } from "../hefestus/js/nucleo/versoes.js";

export const PASTA_ARQUIVO = ".fenix/arquivo";
const REGISTRO = `${PASTA_ARQUIVO}/registro.jsonl`;
const TEXTO = new Set([".md", ".mjs", ".js", ".cjs", ".ts", ".json", ".py", ".ps1", ".bat", ".cmd", ".sh", ".toml", ".yml", ".yaml", ".rs", ".txt", ".html", ".css"]);
const LIMITE_TEXTO = 2 * 1024 * 1024;

const configDe = raiz => {
  const arq = join(raiz, "fenix", "fenix.config.json");
  return existsSync(arq) ? lerJSON(arq) : { formato: "fenix.config", ignorar: [], duplicatasIntencionais: [], obsoletosAceitos: [], portabilidadeAceita: [] };
};
const casa = (arq, prefixos = []) => prefixos.some(p => arq === p || arq.startsWith(p.endsWith("/") ? p : `${p}/`) || (p.includes("*") && new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`).test(arq)));

/** Arquivos versionados (Git) ou, sem Git, todos os da pasta. Sempre sem .fenix/arquivo. */
export function arquivosDoRepositorio(raiz) {
  let lista;
  try { lista = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: raiz, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\0").filter(Boolean); } catch { lista = null; }
  if (!lista?.length) {
    lista = [];
    const andar = d => { for (const n of readdirSync(d)) { if (["node_modules", ".git", "dist", "target"].includes(n)) continue; const c = join(d, n); statSync(c).isDirectory() ? andar(c) : lista.push(rel(raiz, c)); } };
    andar(raiz);
  }
  return lista.filter(f => !f.startsWith(`${PASTA_ARQUIVO}/`) && existsSync(join(raiz, f))).sort();
}

/** Mesmo nome a não ser por um número (LEIA-ME-035.md, LEIA-ME-036.md): os menores são candidatos a substituídos. */
function seriesNumeradas(arquivos) {
  const grupos = new Map();
  for (const f of arquivos.filter(f => [".md", ".txt"].includes(extname(f).toLowerCase()))) {
    const nome = basename(f), m = [...nome.matchAll(/\d{2,}/g)].at(-1);
    if (!m) continue;
    const modelo = `${dirname(f)}/${nome.slice(0, m.index)}#${nome.slice(m.index + m[0].length)}`;
    if (!grupos.has(modelo)) grupos.set(modelo, []);
    grupos.get(modelo).push({ f, n: Number(m[0]) });
  }
  const r = [];
  for (const g of grupos.values()) {
    if (g.length < 2) continue;
    g.sort((a, b) => a.n - b.n);
    const maior = g.at(-1);
    for (const x of g.slice(0, -1)) r.push({ arquivo: x.f, motivo: `série numerada; a mais nova é ${maior.f}` });
  }
  return r;
}

const PADROES_OBSOLETO = [/\bc[oó]pia\b/i, /\bcopy\b/i, /\(\d+\)\.[^.]+$/, /\.(bak|old|orig|tmp)$/i, /~$/, /\bbackup\b/i];
const PADROES_MAQUINA = [
  [/\b[A-Za-z]:\\{1,2}Users\\{1,2}[^\\\s"'`]+/, "caminho de usuário do Windows"],
  [/\bD:\\{1,2}L-SEED\b/i, "caminho D:\\L-SEED"],
  [/(^|[\s"'`(])\/home\/(?!user\b)[a-z][\w-]*\//, "caminho de usuário do Linux"],
  [/(^|[\s"'`(])\/Users\/[A-Za-z][\w-]*\//, "caminho de usuário do macOS"],
];
const PADRAO_EXTERNO = /(?:\.\.\/)+(l-seed|orquestrador|brs3|PDF-Studio|padroes|central-de-programas)\b/g;

/** Relatório completo. Não altera nada. */
export async function auditar(raiz = RAIZ) {
  const erros = [], avisos = [];
  const E = (tipo, mensagem) => erros.push({ tipo, mensagem }), A = (tipo, mensagem) => avisos.push({ tipo, mensagem });
  const cfg = configDe(raiz);

  // 1. contratos
  for (const m of validar("distribuicao", distribuicao(raiz), "distribuicao.json")) E("contrato", m);
  if (existsSync(join(raiz, "fenix", "fenix.config.json"))) for (const m of validar("fenix", cfg, "fenix/fenix.config.json")) E("contrato", m);
  for (const p of distribuicao(raiz).pilares) if (!existsSync(join(raiz, p.pasta))) E("contrato", `pilar ${p.id}: pasta ${p.pasta} não existe`);

  // 2. catálogo e projetos (integridade, dependências, versões)
  const catalogo = await gerarCatalogo(raiz);
  const arqCat = join(raiz, ARQUIVO_CATALOGO);
  if (!existsSync(arqCat)) E("integridade", `${ARQUIVO_CATALOGO} não existe (rode npm run catalogo -- gerar)`);
  else if (readFileSync(arqCat, "utf8") !== JSON.stringify(catalogo, null, 2) + "\n") E("integridade", `${ARQUIVO_CATALOGO} desatualizado (rode npm run catalogo -- gerar)`);
  const lista = projetos(raiz);
  for (const p of lista) { const v = verificarProjeto(raiz, p, catalogo); v.erros.forEach(m => E("projeto", m)); v.avisos.forEach(m => A("projeto", m)); }
  const ids = lista.map(p => p.projeto.id);
  for (const id of new Set(ids)) if (ids.filter(x => x === id).length > 1) E("projeto", `id repetido: ${id}`);
  const pastaCom = join(raiz, "hefestus", "banco-comunidade");
  for (const n of existsSync(pastaCom) ? readdirSync(pastaCom).filter(n => n.endsWith(".peca.json")) : []) {
    const v = await validarPeca(lerJSON(join(pastaCom, n)));
    v.erros.forEach(m => E("peca", `banco-comunidade/${n}: ${m}`));
  }
  const versoesPor = new Map();
  for (const p of catalogo.pecas) { const k = `${p.tipo}/${p.programa}/${p.id}`; versoesPor.set(k, [...(versoesPor.get(k) ?? []), p]); }
  const antigas = new Map(); // tipo/programa → versões antigas sem uso (resumo; a lista completa vai no --json)
  const versoesAntigas = [];
  for (const [k, vs] of versoesPor) {
    if (vs.length < 2) continue;
    const nova = vs.map(v => v.versao).sort(compararVersoes).at(-1);
    for (const v of vs) if (v.versao !== nova && !v.consumidores.length) {
      versoesAntigas.push({ chave: v.chave, maisNova: nova });
      const g = `${v.tipo}/${v.programa}`, a = antigas.get(g) ?? { n: 0, versoes: new Set() };
      a.n++; a.versoes.add(v.versao); antigas.set(g, a);
    }
  }
  for (const [g, a] of antigas) A("versao", `${g}: ${a.n} versão(ões) antiga(s) sem uso (${[...a.versoes].sort(compararVersoes).join(", ")}); candidatas a arquivar no banco`);

  // 3. arquivos: duplicatas, obsoletos, portabilidade, autoria
  const arquivos = arquivosDoRepositorio(raiz).filter(f => !casa(f, cfg.ignorar));
  const porHash = new Map();
  for (const f of arquivos) {
    const dados = readFileSync(join(raiz, f));
    if (!dados.length) continue;
    const h = sha256(dados);
    porHash.set(h, [...(porHash.get(h) ?? []), f]);
    if (TEXTO.has(extname(f).toLowerCase()) && dados.length <= LIMITE_TEXTO && !casa(f, cfg.portabilidadeAceita)) {
      const t = dados.toString("utf8");
      for (const [re, o] of PADROES_MAQUINA) { const m = re.exec(t); if (m) A("portabilidade", `${f}: ${o} (${m[0].trim().slice(0, 60)})`); }
      for (const m of t.matchAll(PADRAO_EXTERNO)) {
        const alvo = resolve(join(raiz, dirname(f)), m[0]);
        if (!alvo.startsWith(raiz + "/") || !existsSync(alvo)) { A("portabilidade", `${f}: depende de ${m[0]}, fora desta distribuição`); break; }
      }
    }
  }
  const intencional = grupo => cfg.duplicatasIntencionais.some(s => grupo.every(f => casa(f, s)));
  const duplicatas = [...porHash.entries()].filter(([, g]) => g.length > 1 && !intencional(g)).map(([hash, g]) => ({ hash, arquivos: g, bytes: statSync(join(raiz, g[0])).size }));
  for (const d of duplicatas) A("duplicata", `${d.arquivos.join(" = ")} (${d.bytes} bytes)`);
  const obsoletos = [
    ...arquivos.filter(f => PADROES_OBSOLETO.some(re => re.test(basename(f)))).map(f => ({ arquivo: f, motivo: "nome de cópia ou backup" })),
    ...seriesNumeradas(arquivos),
  ].filter(o => !casa(o.arquivo, cfg.obsoletosAceitos));
  for (const o of obsoletos) A("obsoleto", `${o.arquivo}: ${o.motivo}`);
  for (const f of ["LICENSE", "NOTICE"]) if (!existsSync(join(raiz, f))) E("autoria", `falta ${f} na raiz`);
  const terceiros = join(raiz, "hefestus", "terceiros");
  for (const d of existsSync(terceiros) ? readdirSync(terceiros) : [])
    if (statSync(join(terceiros, d)).isDirectory() && !readdirSync(join(terceiros, d)).some(n => /^(LICEN[CS]E|COPYING)/i.test(n))) E("autoria", `hefestus/terceiros/${d}: sem arquivo de licença`);

  const bytes = arquivos.reduce((s, f) => s + statSync(join(raiz, f)).size, 0);
  const arquivados = registro(raiz).filter(r => r.acao === "arquivar" && !registro(raiz).some(x => x.acao === "restaurar" && x.id === r.id)).length;
  return {
    resumo: { arquivos: arquivos.length, bytes, projetos: lista.length, pecasNoCatalogo: catalogo.pecas.length, duplicatas: duplicatas.length, obsoletos: obsoletos.length, arquivados, erros: erros.length, avisos: avisos.length },
    erros, avisos, duplicatas, obsoletos, versoesAntigas,
  };
}

export function relatorioMarkdown(r) {
  const s = r.resumo, porTipo = l => Object.entries(l.reduce((a, x) => ((a[x.tipo] = (a[x.tipo] ?? 0) + 1), a), {})).map(([t, n]) => `${t}: ${n}`).join(", ");
  const L = ["# Relatório da Fênix", "",
    `${s.arquivos} arquivos (${(s.bytes / 1048576).toFixed(1)} MB) · ${s.projetos} projetos · ${s.pecasNoCatalogo} peças no catálogo · ${s.arquivados} item(ns) arquivado(s)`, "",
    `**${s.erros} erro(s)**${s.erros ? ` (${porTipo(r.erros)})` : ""} · **${s.avisos} aviso(s)**${s.avisos ? ` (${porTipo(r.avisos)})` : ""}`, ""];
  if (r.erros.length) L.push("## Erros", "", ...r.erros.map(e => `- **${e.tipo}** — ${e.mensagem}`), "");
  if (r.avisos.length) L.push("## Avisos", "", ...r.avisos.map(a => `- ${a.tipo} — ${a.mensagem}`), "");
  L.push("Nada foi alterado. Para tirar algo do caminho sem perder: `npm run fenix -- arquivar <caminho> --motivo \"…\"`.");
  return L.join("\n");
}

// ---------------------------------------------------------------- arquivar e restaurar
export function registro(raiz = RAIZ) {
  const arq = join(raiz, REGISTRO);
  return existsSync(arq) ? readFileSync(arq, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
}
function hashDe(caminho) {
  if (!statSync(caminho).isDirectory()) return sha256(readFileSync(caminho));
  const partes = [];
  const andar = (d, prefixo) => { for (const n of readdirSync(d).sort()) { const c = join(d, n); statSync(c).isDirectory() ? andar(c, `${prefixo}${n}/`) : partes.push(`${prefixo}${n}:${sha256(readFileSync(c))}`); } };
  andar(caminho, "");
  return sha256(partes.join("\n"));
}

export function arquivar(raiz, caminho, { motivo, agora = new Date() } = {}) {
  if (!motivo) throw new Error("diga o motivo: --motivo");
  const relativo = rel(raiz, resolve(raiz, caminho));
  const origem = join(raiz, relativo);
  if (relativo.startsWith("..") || !existsSync(origem)) throw new Error(`não existe nesta distribuição: ${caminho}`);
  if (relativo === "" || relativo === ".git" || relativo.startsWith(".git/") || relativo.startsWith(".fenix")) throw new Error(`não se arquiva ${relativo || "a raiz"}`);
  const hash = hashDe(origem);
  const id = `arq-${agora.toISOString().replace(/\D/g, "").slice(0, 14)}-${hash.slice(7, 11)}`;
  const destino = join(raiz, PASTA_ARQUIVO, id, relativo);
  mkdirSync(dirname(destino), { recursive: true });
  renameSync(origem, destino);
  const r = { acao: "arquivar", id, caminho: relativo, hash, motivo, em: agora.toISOString() };
  appendFileSync(join(raiz, REGISTRO), JSON.stringify(r) + "\n");
  return r;
}

export function restaurar(raiz, chave, { agora = new Date() } = {}) {
  const regs = registro(raiz);
  const restaurados = new Set(regs.filter(r => r.acao === "restaurar").map(r => r.id));
  const r = regs.filter(x => x.acao === "arquivar" && !restaurados.has(x.id) && (x.id === chave || x.caminho === chave)).at(-1);
  if (!r) throw new Error(`nada arquivado com ${chave} (veja: fenix arquivados)`);
  const guardado = join(raiz, PASTA_ARQUIVO, r.id, r.caminho), destino = join(raiz, r.caminho);
  if (existsSync(destino)) throw new Error(`${r.caminho} já existe; renomeie ou arquive o atual antes de restaurar`);
  if (hashDe(guardado) !== r.hash) throw new Error(`${r.id}: o conteúdo guardado mudou (hash não confere); nada foi movido`);
  mkdirSync(dirname(destino), { recursive: true });
  renameSync(guardado, destino);
  const volta = { acao: "restaurar", id: r.id, caminho: r.caminho, hash: r.hash, em: agora.toISOString() };
  appendFileSync(join(raiz, REGISTRO), JSON.stringify(volta) + "\n");
  return volta;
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
  const o = opcoes(args);
  if (comando === "auditar") {
    const r = await auditar(RAIZ);
    const texto = o.json ? JSON.stringify(r, null, 2) : relatorioMarkdown(r);
    if (typeof o.saida === "string") writeFileSync(o.saida, texto + "\n");
    console.log(texto);
    return o.estrito && r.erros.length ? 1 : 0;
  }
  if (comando === "arquivar") { console.log(JSON.stringify({ ok: true, ...arquivar(RAIZ, o._[0], { motivo: o.motivo }) }, null, 2)); return 0; }
  if (comando === "restaurar") { console.log(JSON.stringify({ ok: true, ...restaurar(RAIZ, o._[0]) }, null, 2)); return 0; }
  if (comando === "arquivados") {
    const regs = registro(RAIZ), voltaram = new Set(regs.filter(r => r.acao === "restaurar").map(r => r.id));
    console.log(JSON.stringify({ ok: true, arquivados: regs.filter(r => r.acao === "arquivar" && !voltaram.has(r.id)) }, null, 2));
    return 0;
  }
  console.log("Comandos: auditar [--json] [--saida A] [--estrito] | arquivar <caminho> --motivo M | restaurar <id|caminho> | arquivados");
  return comando ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  principal(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(`erro: ${e.message}`); process.exit(1); });
