// Catálogo central da distribuição (pilar Hefestus): o que existe, de onde veio, quem usa.
//
//   gerar [--verificar]   junta banco oficial + banco-comunidade + capacidades dos projetos em
//                         catalogo/catalogo.json. Com --verificar, só confere se está atualizado (CI).
//   buscar <texto...>     "isso já existe?" — Hefestus Primeiro, antes de criar.
//   mostrar <ref>         a peça que atende a referência (tipo/programa/id@faixa).
//
// Contrato: contratos/catalogo.schema.json. Só lê as peças; não executa nada.
import { readFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { descompactar, deBase64, lerRef, canonico } from "../js/nucleo/armazem.js";
import { maiorQueSatisfaz, compararVersoes } from "../js/nucleo/versoes.js";
import { RAIZ, lerJSON, gravarJSON, exigir, validar, projetos, sha256 } from "../../contratos/contratos.mjs";

export const ARQUIVO_CATALOGO = "catalogo/catalogo.json";
const BANCO = "hefestus/banco/ferramentas.hefestus.json";
const COMUNIDADE = "hefestus/banco-comunidade";

const slugDe = id => id.replace(/^prj-/, "");
const normal = t => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

async function descricaoDe(entrada, blob) {
  if (entrada.formato !== "json" || !blob || blob.tamanhoOriginal > 256 * 1024) return entrada.origem?.descricao ?? "";
  try { return JSON.parse(await descompactar(deBase64(blob.base64), blob.compactacao)).descricao ?? entrada.origem?.descricao ?? ""; }
  catch { return entrada.origem?.descricao ?? ""; }
}

async function pecasDoPacote(pacote, fonte, extra) {
  const lista = [];
  for (const e of pacote.indice ?? []) {
    lista.push({
      chave: e.chave, tipo: e.tipo, programa: e.programa, id: e.id, versao: e.versao, hash: e.hash, fonte,
      descricao: await descricaoDe(e, pacote.blobs?.[e.hash]),
      runtime: e.runtime ?? "", entradas: Object.keys(e.contrato?.properties ?? {}),
      ...extra, consumidores: [],
    });
  }
  return lista;
}

/** Monta o catálogo (objeto). Determinístico: mesma entrada, mesmo arquivo. */
export async function gerarCatalogo(raiz = RAIZ) {
  const fontes = [], pecas = [];
  if (existsSync(join(raiz, BANCO))) {
    fontes.push(BANCO);
    pecas.push(...await pecasDoPacote(lerJSON(join(raiz, BANCO)), "banco-oficial", { autoria: "Hefestus (banco oficial)", licenca: "Apache-2.0" }));
  }
  const pastaComunidade = join(raiz, COMUNIDADE);
  for (const nome of existsSync(pastaComunidade) ? readdirSync(pastaComunidade).filter(n => n.endsWith(".peca.json")).sort() : []) {
    const arq = `${COMUNIDADE}/${nome}`, pacote = lerJSON(join(raiz, arq));
    fontes.push(arq);
    pecas.push(...await pecasDoPacote(pacote, "banco-comunidade", { autoria: pacote.contribuicao?.autor ?? "", licenca: pacote.contribuicao?.licenca ?? "", arquivo: arq }));
  }
  // Projeto fora do contrato não entra (a Fênix e fabrica verificar apontam o erro).
  const todos = projetos(raiz).filter(p => !validar("projeto", p.projeto).length);
  for (const { pasta, rel: relPasta, projeto } of todos) {
    fontes.push(`${relPasta}/projeto.json`);
    for (const c of projeto.capacidades) {
      const arquivo = c.arquivo ? `${relPasta}/${c.arquivo}` : undefined;
      const hash = arquivo && existsSync(join(raiz, arquivo)) ? sha256(readFileSync(join(raiz, arquivo))) : sha256(canonico(c));
      pecas.push({
        chave: `capacidade/${slugDe(projeto.id)}/${c.id}@${c.versao}`, tipo: "capacidade", programa: slugDe(projeto.id), id: c.id, versao: c.versao,
        hash, fonte: "projeto", descricao: c.descricao, runtime: "", entradas: Object.keys(c.contrato?.properties ?? {}),
        autoria: projeto.autoria.autores.join(", "), licenca: projeto.autoria.licenca, ...(arquivo ? { arquivo } : {}), consumidores: [],
      });
    }
  }
  pecas.sort((a, b) => a.chave.localeCompare(b.chave));
  const catalogo = { formato: "distribuicao.catalogo", versaoFormato: 1, fontes, pecas };
  for (const { projeto } of todos) for (const d of projeto.dependencias) {
    const p = resolver(catalogo, d.ref);
    if (p && !p.consumidores.includes(projeto.id)) p.consumidores.push(projeto.id);
  }
  for (const p of pecas) p.consumidores.sort();
  return exigir("catalogo", catalogo, "catalogo");
}

/** A peça de maior versão que atende à referência "tipo/programa/id@faixa", ou null. */
export function resolver(catalogo, ref) {
  const r = lerRef(ref);
  const candidatas = catalogo.pecas.filter(p => p.tipo === r.tipo && p.programa === r.programa && p.id === r.id);
  const v = maiorQueSatisfaz(candidatas.map(p => p.versao), r.faixa);
  return v ? candidatas.find(p => p.versao === v) : null;
}

/** Peças parecidas com o texto, só a versão mais nova de cada uma, da mais relevante para a menos. */
export function buscar(catalogo, texto, { n = 10 } = {}) {
  const termos = normal(texto).split(/[^a-z0-9]+/).filter(t => t.length > 1);
  if (!termos.length) return [];
  const novas = new Map();
  for (const p of catalogo.pecas) {
    const k = `${p.tipo}/${p.programa}/${p.id}`;
    if (!novas.has(k) || compararVersoes(p.versao, novas.get(k).versao) > 0) novas.set(k, p);
  }
  // Palavra rara pesa mais (como "juntar"); palavra que aparece em quase tudo pesa menos (como "pdf").
  const docs = [...novas.values()].map(p => ({ p, idTokens: normal(p.id).split(/[_.-]+/), id: normal(p.id), desc: normal(p.descricao), prog: normal(p.programa), ent: normal(p.entradas.join(" ")) }));
  const peso = Object.fromEntries(termos.map(t => {
    const df = docs.filter(d => d.id.includes(t) || d.desc.includes(t) || d.prog.includes(t) || d.ent.includes(t)).length;
    return [t, df ? 1 + Math.log(docs.length / df) : 0];
  }));
  const resultado = [];
  for (const { p, idTokens, id, desc, prog, ent } of docs) {
    let pontos = 0;
    for (const t of termos) pontos += peso[t] * ((idTokens.includes(t) ? 3 : id.includes(t) ? 1 : 0) + (desc.includes(t) ? 1 : 0) + (prog.includes(t) ? 1 : 0) + (ent.includes(t) ? 1 : 0));
    if (pontos) resultado.push({ pontos: Math.round(pontos * 100) / 100, ref: `${p.tipo}/${p.programa}/${p.id}@^${p.versao}`, chave: p.chave, fonte: p.fonte, descricao: p.descricao.slice(0, 160), consumidores: p.consumidores.length });
  }
  return resultado.sort((a, b) => b.pontos - a.pontos || a.chave.localeCompare(b.chave)).slice(0, n);
}

/** Catálogo gravado (ou gera na hora, se ainda não existir). */
export async function catalogo(raiz = RAIZ) {
  const arq = join(raiz, ARQUIVO_CATALOGO);
  return existsSync(arq) ? lerJSON(arq) : gerarCatalogo(raiz);
}

/** Gera e grava catalogo/catalogo.json (só se mudou). Com {simular: true}, só compara. */
export async function gravarCatalogo(raiz = RAIZ, { simular = false } = {}) {
  const novo = await gerarCatalogo(raiz);
  const arq = join(raiz, ARQUIVO_CATALOGO);
  const mudou = !existsSync(arq) || readFileSync(arq, "utf8") !== JSON.stringify(novo, null, 2) + "\n";
  if (mudou && !simular) { mkdirSync(dirname(arq), { recursive: true }); gravarJSON(arq, novo); }
  return { catalogo: novo, mudou };
}

async function principal([comando, ...args]) {
  if (comando === "gerar") {
    const verificar = args.includes("--verificar");
    const { catalogo: novo, mudou } = await gravarCatalogo(RAIZ, { simular: verificar });
    const igual = !mudou;
    if (verificar) {
      console.log(igual ? "catálogo atualizado" : "catálogo desatualizado: rode npm run sincronizar e envie o arquivo");
      return igual ? 0 : 1;
    }
    const porFonte = {};
    for (const p of novo.pecas) porFonte[p.fonte] = (porFonte[p.fonte] ?? 0) + 1;
    console.log(JSON.stringify({ ok: true, arquivo: ARQUIVO_CATALOGO, pecas: novo.pecas.length, porFonte, mudou: !igual }, null, 2));
    return 0;
  }
  if (comando === "buscar") {
    const r = buscar(await catalogo(), args.filter(a => !a.startsWith("--")).join(" "));
    console.log(JSON.stringify({ ok: true, encontrados: r.length, resultados: r, dica: r.length ? "use: npm run fabrica -- usar <projeto> <ref>" : "nada parecido: crie e declare como capacidade no projeto.json" }, null, 2));
    return 0;
  }
  if (comando === "mostrar") {
    const p = resolver(await catalogo(), args[0]);
    console.log(JSON.stringify(p ? { ok: true, peca: p } : { ok: false, erro: `nada atende ${args[0]}` }, null, 2));
    return p ? 0 : 1;
  }
  console.log("Comandos: gerar [--verificar] | buscar <texto> | mostrar <tipo/programa/id@faixa>");
  return comando ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  principal(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(`erro: ${e.message}`); process.exit(1); });
