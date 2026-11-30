// Catálogo central: junta as fontes, resolve faixas de versão, busca (Hefestus Primeiro), registra consumidores.
import test from "node:test";
import assert from "node:assert/strict";
import { gerarCatalogo, resolver, buscar } from "../ferramentas/catalogo.mjs";
import { validar } from "../../contratos/contratos.mjs";
import { distribuicaoTemporaria, projetoComCapacidade } from "../../fabrica/testes/apoio.mjs";

test("capacidades dos projetos entram no catálogo, que cumpre o contrato e é determinístico", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  const a = await gerarCatalogo(d.raiz), b = await gerarCatalogo(d.raiz);
  assert.deepEqual(validar("catalogo", a), []);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  const p = a.pecas.find(x => x.chave === "capacidade/biblioteca/somar@1.2.0");
  assert.equal(p.fonte, "projeto");
  assert.match(p.hash, /^sha256:[0-9a-f]{64}$/);
  assert.deepEqual(p.entradas, ["a", "b"]);
  assert.equal(p.arquivo, "fabrica/projetos/biblioteca/somar.mjs");
});

test("resolver escolhe a maior versão dentro da faixa", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d, "biblioteca", { versao: "1.2.0" });
  projetoComCapacidade(d, "outra", { versao: "2.0.0" });
  const cat = await gerarCatalogo(d.raiz);
  assert.equal(resolver(cat, "capacidade/biblioteca/somar@^1.0.0").versao, "1.2.0");
  assert.equal(resolver(cat, "capacidade/biblioteca/somar@^2.0.0"), null);
  assert.equal(resolver(cat, "capacidade/outra/somar@*").versao, "2.0.0");
});

test("buscar acha pelo nome e pela descrição, sem distinguir acentos", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  const cat = await gerarCatalogo(d.raiz);
  assert.equal(buscar(cat, "somar")[0].chave, "capacidade/biblioteca/somar@1.2.0");
  assert.equal(buscar(cat, "números inteiros")[0].ref, "capacidade/biblioteca/somar@^1.2.0");
  assert.deepEqual(buscar(cat, "xilofone"), []);
});

test("quem depende de uma peça aparece como consumidor", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  d.json("fabrica/projetos/app/projeto.json", {
    formato: "distribuicao.projeto", versaoFormato: 1, id: "prj-app", nome: "App", versao: "0.1.0", tipo: "programa", descricao: "Usa a soma",
    autoria: { autores: ["Bia"], licenca: "MIT" }, capacidades: [],
    dependencias: [{ ref: "capacidade/biblioteca/somar@^1.0.0", relacao: "reutiliza", motivo: "não reescrever a soma" }],
  });
  const cat = await gerarCatalogo(d.raiz);
  assert.deepEqual(cat.pecas.find(p => p.id === "somar").consumidores, ["prj-app"]);
});

test("buscar: palavra rara pesa mais que palavra comum (juntar > pdf)", () => {
  const peca = (id, descricao) => ({ chave: `ferramenta/pdf-studio/${id}@1.0.0`, tipo: "ferramenta", programa: "pdf-studio", id, versao: "1.0.0", descricao, entradas: [], consumidores: [] });
  const cat = { pecas: [peca("insertpdf", "Inserir outro PDF"), peca("pdfa", "PDF/A"), peca("merge", "Juntar PDFs"), peca("split", "Dividir por página"), peca("compress", "Comprimir PDF")] };
  assert.deepEqual(buscar(cat, "juntar pdf dividir").slice(0, 2).map(r => r.chave), ["ferramenta/pdf-studio/merge@1.0.0", "ferramenta/pdf-studio/split@1.0.0"]);
});
