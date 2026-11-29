// Contratos entre os pilares: carregar esquemas, validar, achar projetos. Sem dependências.
// O validador é o mesmo do Hefestus (js/shell/perfil.js): subconjunto de JSON Schema
// (type, const, enum, pattern, required, properties, additionalProperties, items, minItems, minLength).
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { validarEsquema } from "../hefestus/js/shell/perfil.js";

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PASTA_CONTRATOS = dirname(fileURLToPath(import.meta.url));

export const lerJSON = arq => JSON.parse(readFileSync(arq, "utf8"));
/** JSON com 2 espaços e quebra final: diffs pequenos e estáveis. */
export const gravarJSON = (arq, v) => writeFileSync(arq, JSON.stringify(v, null, 2) + "\n");
export const rel = (raiz, arq) => relative(raiz, arq).split(sep).join("/");
export const sha256 = dados => "sha256:" + createHash("sha256").update(dados).digest("hex");

const cache = new Map();
export function esquema(nome) {
  if (!cache.has(nome)) cache.set(nome, lerJSON(join(PASTA_CONTRATOS, `${nome}.schema.json`)));
  return cache.get(nome);
}

/** Erros (lista vazia = válido) de um valor contra contratos/<nome>.schema.json. */
export const validar = (nome, valor, rotulo = nome) => validarEsquema(valor, esquema(nome), rotulo);

/** Lança com todos os erros juntos. Para quem produz um arquivo: valide antes de gravar. */
export function exigir(nome, valor, rotulo) {
  const erros = validar(nome, valor, rotulo);
  if (erros.length) throw new Error(`contrato ${nome} violado:\n  ${erros.join("\n  ")}`);
  return valor;
}

/** Manifesto da distribuição (distribuicao.json na raiz). */
export const distribuicao = (raiz = RAIZ) => lerJSON(join(raiz, "distribuicao.json"));

/**
 * Pastas de projeto declaradas em distribuicao.json.projetos ("fabrica/projetos/*" expande um nível).
 * Só entra a pasta que tem projeto.json.
 */
export function pastasDeProjetos(raiz = RAIZ) {
  const pastas = [];
  for (const padrao of distribuicao(raiz).projetos) {
    const base = padrao.endsWith("/*") ? join(raiz, padrao.slice(0, -2)) : null;
    const candidatas = base ? (existsSync(base) ? readdirSync(base).map(n => join(base, n)).filter(p => statSync(p).isDirectory()) : []) : [join(raiz, padrao)];
    for (const p of candidatas.sort()) if (existsSync(join(p, "projeto.json"))) pastas.push(p);
  }
  return pastas;
}

/** [{pasta, rel, projeto}] de todos os projetos da distribuição. */
export const projetos = (raiz = RAIZ) => pastasDeProjetos(raiz).map(pasta => ({ pasta, rel: rel(raiz, pasta), projeto: lerJSON(join(pasta, "projeto.json")) }));
