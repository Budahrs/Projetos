// Fluxo da distribuição: sincronizar (idempotente), verificar (o que o CI confere), sugerir, status e montar.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sincronizar, verificar } from "../distribuicao.mjs";
import { novoProjeto, usar, sugerir, status, montar } from "../fabrica/fabrica.mjs";
import { gerarCatalogo } from "../hefestus/ferramentas/catalogo.mjs";
import { distribuicaoTemporaria, projetoComCapacidade } from "../fabrica/testes/apoio.mjs";

const NOVO = { nome: "Calculadora", autor: "Ana", descricao: "Soma números inteiros digitados pelo usuário" };

test("sincronizar deixa catálogo, locks e DNAs em dia; a segunda vez não muda nada", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "calc", NOVO);
  await usar(d.raiz, "calc", "capacidade/biblioteca/somar@^1.0.0", { motivo: "reaproveitar", catalogo: await gerarCatalogo(d.raiz) });
  const r1 = await sincronizar(d.raiz);
  assert.ok(existsSync(join(d.raiz, "catalogo/catalogo.json")));
  assert.ok(r1.dnas.includes("fabrica/projetos/calc/DNA.md"));
  assert.deepEqual(r1.fenix.erros, []);
  const r2 = await sincronizar(d.raiz);
  assert.equal(r2.catalogo.mudou, false);
  assert.deepEqual([r2.locks, r2.dnas], [[], []]);
  assert.equal((await verificar(d.raiz)).ok, true);
});

test("mudou uma peça: verificar reprova até sincronizar; o lock acompanha o novo conteúdo", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "calc", NOVO);
  await usar(d.raiz, "calc", "capacidade/biblioteca/somar@^1.0.0", { motivo: "reaproveitar", catalogo: await gerarCatalogo(d.raiz) });
  await sincronizar(d.raiz);
  const lockAntes = readFileSync(join(d.raiz, "fabrica/projetos/calc/projeto.lock.json"), "utf8");
  d.escrever("fabrica/projetos/biblioteca/somar.mjs", "export const somar = (a, b) => Number(a) + Number(b);\n");
  const v = await verificar(d.raiz);
  assert.equal(v.ok, false);
  assert.match(v.erros.join("\n"), /desatualizado/);
  const r = await sincronizar(d.raiz);
  assert.ok(r.locks.includes("fabrica/projetos/calc/projeto.lock.json"));
  assert.notEqual(readFileSync(join(d.raiz, "fabrica/projetos/calc/projeto.lock.json"), "utf8"), lockAntes);
  assert.equal((await verificar(d.raiz)).ok, true);
});

test("sugerir acha o que já existe e tira o que o projeto já usa ou ele mesmo oferece", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "calc", NOVO);
  let cat = await gerarCatalogo(d.raiz);
  assert.deepEqual(sugerir(d.raiz, "calc", cat).map(s => s.ref), ["capacidade/biblioteca/somar@^1.2.0"]);
  assert.deepEqual(sugerir(d.raiz, "biblioteca", cat, "somar"), [], "a própria capacidade não é sugerida");
  await usar(d.raiz, "calc", "capacidade/biblioteca/somar@^1.0.0", { motivo: "reaproveitar", catalogo: cat });
  cat = await gerarCatalogo(d.raiz);
  assert.deepEqual(sugerir(d.raiz, "calc", cat), []);
});

test("status aponta o próximo passo na ordem do fluxo", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "calc", NOVO);
  let cat = await gerarCatalogo(d.raiz);
  assert.match(status(d.raiz, "calc", cat).proximo, /sugerir calc/);
  await usar(d.raiz, "calc", "capacidade/biblioteca/somar@^1.0.0", { motivo: "reaproveitar", catalogo: cat });
  d.escrever("fabrica/projetos/biblioteca/somar.mjs", "mudou\n");
  cat = await gerarCatalogo(d.raiz);
  assert.equal(status(d.raiz, "calc", cat).proximo, "npm run sincronizar");
  await sincronizar(d.raiz);
  assert.match(status(d.raiz, "calc", await gerarCatalogo(d.raiz)).proximo, /capacidades/);
  assert.equal(status(d.raiz, "biblioteca", cat).proximo, "em dia: nada pendente");
});

test("montar aplica o lote na interface e mostra os comandos pendentes; lote ruim não grava nada", { timeout: 120000 }, () => {
  const d = distribuicaoTemporaria({ comHefestus: true });
  novoProjeto(d.raiz, "calc", { ...NOVO, interface: true });
  const passos = join(d.raiz, "passos.json");
  writeFileSync(passos, JSON.stringify([
    { ferramenta: "criar_elemento", args: { tipo: "botao", x: 20, y: 20, propriedades: { rotulo: "Calcular" } } },
    { ferramenta: "ligar_evento", args: { id: "botao_1", evento: "onClick", sinal: "calcular_soma" } },
  ]));
  const r = montar(d.raiz, "calc", passos);
  assert.equal(r.passos, 2);
  assert.deepEqual(r.ligacoes.pendentes, ["Calcular"]);
  const antes = readFileSync(join(d.raiz, "fabrica/projetos/calc/interface.hefestus"), "utf8");
  writeFileSync(passos, JSON.stringify([{ ferramenta: "nao_existe", args: {} }]));
  assert.throws(() => montar(d.raiz, "calc", passos), /nada foi gravado/);
  assert.equal(readFileSync(join(d.raiz, "fabrica/projetos/calc/interface.hefestus"), "utf8"), antes);
  assert.throws(() => montar(d.raiz, "calc", join(tmpdir(), "nao-existe.json")), /não encontrado/);
});
