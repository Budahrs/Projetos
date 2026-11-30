// Distribuição mínima numa pasta temporária, para testar os pilares sem tocar no repositório.
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

export const RAIZ_REAL = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function distribuicaoTemporaria({ comHefestus = false } = {}) {
  const raiz = mkdtempSync(join(tmpdir(), "distribuicao-"));
  const json = (arq, v) => { mkdirSync(dirname(join(raiz, arq)), { recursive: true }); writeFileSync(join(raiz, arq), JSON.stringify(v, null, 2) + "\n"); };
  json("distribuicao.json", {
    formato: "distribuicao", versaoFormato: 1, nome: "teste", versao: "0.0.1",
    pilares: [{ id: "fabrica", pasta: "fabrica", responsabilidade: "teste" }],
    projetos: ["fabrica/projetos/*"],
  });
  mkdirSync(join(raiz, "fabrica", "projetos"), { recursive: true });
  writeFileSync(join(raiz, "LICENSE"), "licença de teste\n");
  writeFileSync(join(raiz, "NOTICE"), "aviso de teste\n");
  if (comHefestus) symlinkSync(join(RAIZ_REAL, "hefestus"), join(raiz, "hefestus"), "dir");
  return { raiz, json, escrever: (arq, t) => { mkdirSync(dirname(join(raiz, arq)), { recursive: true }); writeFileSync(join(raiz, arq), t); } };
}

/** Projeto que oferece uma capacidade com arquivo próprio. */
export function projetoComCapacidade(d, slug = "biblioteca", { versao = "1.2.0", codigo = "export const somar = (a, b) => a + b;\n" } = {}) {
  d.escrever(`fabrica/projetos/${slug}/somar.mjs`, codigo);
  d.json(`fabrica/projetos/${slug}/projeto.json`, {
    formato: "distribuicao.projeto", versaoFormato: 1, id: `prj-${slug}`, nome: "Biblioteca", versao: "1.0.0", tipo: "biblioteca",
    descricao: "Funções de soma", autoria: { autores: ["Ana"], licenca: "Apache-2.0" }, dependencias: [],
    capacidades: [{ id: "somar", versao, descricao: "Soma dois números inteiros", arquivo: "somar.mjs", contrato: { type: "object", properties: { a: { type: "number" }, b: { type: "number" } } } }],
  });
  d.escrever(`fabrica/projetos/${slug}/DNA.md`, "# DNA\n\n## Visão Atual\n\n<!-- dna-atual:inicio -->\n<!-- dna-atual:fim -->\n\n## Visão Pretendida\n\nx\n\n## Visão Reconstruída\n\n## Requisitos e identidade\n\n## Decisões\n");
}
