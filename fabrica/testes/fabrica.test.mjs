// Fábrica: projeto novo, Hefestus Primeiro (usar), lock, verificação, DNA preservando o que é humano, construção.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { novoProjeto, usar, verificarProjeto, atualizarDNA, acharProjeto, construir, travar } from "../fabrica.mjs";
import { gerarCatalogo } from "../../hefestus/ferramentas/catalogo.mjs";
import { validar, lerJSON } from "../../contratos/contratos.mjs";
import { distribuicaoTemporaria, projetoComCapacidade } from "./apoio.mjs";

const NOVO = { nome: "Gestor de Sprites", autor: "Ana", descricao: "Organiza sprites de jogos" };

test("novo cria projeto.json válido e DNA com as cinco seções", () => {
  const d = distribuicaoTemporaria();
  const { pasta, projeto } = novoProjeto(d.raiz, "gestor-sprites", NOVO);
  assert.equal(pasta, "fabrica/projetos/gestor-sprites");
  assert.equal(projeto.id, "prj-gestor-sprites");
  assert.deepEqual(validar("projeto", lerJSON(join(d.raiz, pasta, "projeto.json"))), []);
  const dna = readFileSync(join(d.raiz, pasta, "DNA.md"), "utf8");
  for (const s of ["## Visão Atual", "<!-- dna-atual:inicio -->", "## Visão Pretendida", "Organiza sprites de jogos", "## Visão Reconstruída", "## Requisitos e identidade", "## Decisões"]) assert.ok(dna.includes(s), s);
  assert.throws(() => novoProjeto(d.raiz, "gestor-sprites", NOVO), /já existe/);
  assert.throws(() => novoProjeto(d.raiz, "Gestor Sprites", NOVO), /kebab-case/);
});

test("usar registra a peça do catálogo, trava versão e hash; ref inexistente é recusada", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "app", NOVO);
  const cat = await gerarCatalogo(d.raiz);
  const r = await usar(d.raiz, "app", "capacidade/biblioteca/somar@^1.0.0", { motivo: "reaproveitar a soma", catalogo: cat });
  assert.equal(r.peca, "capacidade/biblioteca/somar@1.2.0");
  const lock = lerJSON(join(d.raiz, "fabrica/projetos/app/projeto.lock.json"));
  assert.deepEqual(validar("lock", lock), []);
  assert.equal(lock.dependencias[0].versao, "1.2.0");
  assert.equal((await usar(d.raiz, "prj-app", "capacidade/biblioteca/somar@^1.0.0", { motivo: "de novo", catalogo: cat })).acao, "ja-usava");
  await assert.rejects(usar(d.raiz, "app", "capacidade/biblioteca/dividir@*", { motivo: "x", catalogo: cat }), /nada no catálogo/);
  await assert.rejects(usar(d.raiz, "app", "capacidade/biblioteca/somar@*", { catalogo: cat }), /--motivo/);
});

test("verificar: lock divergente vira aviso; dependência sumida e lock ausente viram erro", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  novoProjeto(d.raiz, "app", NOVO);
  let cat = await gerarCatalogo(d.raiz);
  await usar(d.raiz, "app", "capacidade/biblioteca/somar@^1.0.0", { motivo: "soma", catalogo: cat });
  assert.deepEqual(verificarProjeto(d.raiz, acharProjeto(d.raiz, "app"), cat).erros, []);
  d.escrever("fabrica/projetos/biblioteca/somar.mjs", "export const somar = (a, b) => b + a;\n");
  cat = await gerarCatalogo(d.raiz);
  assert.ok(verificarProjeto(d.raiz, acharProjeto(d.raiz, "app"), cat).avisos.some(a => a.includes("com outro conteúdo")));
  travar(d.raiz, acharProjeto(d.raiz, "app"), cat);
  assert.deepEqual(verificarProjeto(d.raiz, acharProjeto(d.raiz, "app"), cat).avisos, []);
  const p = acharProjeto(d.raiz, "app");
  p.projeto.dependencias.push({ ref: "capacidade/biblioteca/dividir@*", relacao: "depende_de", motivo: "x" });
  const v = verificarProjeto(d.raiz, p, cat);
  assert.ok(v.erros.some(e => e.includes("não está no catálogo")));
  assert.ok(v.erros.some(e => e.includes("fora do lock")));
});

test("verificar: id que não confere com a pasta e arquivo declarado que não existe", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  const arq = join(d.raiz, "fabrica/projetos/biblioteca/projeto.json");
  const p = lerJSON(arq);
  p.id = "prj-outro-nome"; p.capacidades[0].arquivo = "sumiu.mjs";
  writeFileSync(arq, JSON.stringify(p));
  const v = verificarProjeto(d.raiz, { pasta: join(d.raiz, "fabrica/projetos/biblioteca"), rel: "fabrica/projetos/biblioteca", projeto: p }, await gerarCatalogo(d.raiz));
  assert.ok(v.erros.some(e => e.includes("não confere com a pasta")));
  assert.ok(v.erros.some(e => e.includes("sumiu.mjs")));
});

test("dna refaz só a Visão Atual e preserva o que pessoas escreveram", async () => {
  const d = distribuicaoTemporaria();
  projetoComCapacidade(d);
  const arq = join(d.raiz, "fabrica/projetos/biblioteca/DNA.md");
  writeFileSync(arq, readFileSync(arq, "utf8").replace("## Decisões\n", "## Decisões\n\n| 2026-11-29 | Usar inteiros | Escrita humana |\n"));
  const cat = await gerarCatalogo(d.raiz);
  assert.equal(atualizarDNA(d.raiz, acharProjeto(d.raiz, "biblioteca"), cat), true);
  const t = readFileSync(arq, "utf8");
  assert.ok(t.includes("| 2026-11-29 | Usar inteiros | Escrita humana |"));
  assert.ok(t.includes("capacidade/biblioteca/somar"));
  assert.equal(atualizarDNA(d.raiz, acharProjeto(d.raiz, "biblioteca"), cat), false, "mesmo estado, mesmo texto");
  writeFileSync(arq, "# sem marcadores\n");
  assert.throws(() => atualizarDNA(d.raiz, acharProjeto(d.raiz, "biblioteca"), cat), /sem os marcadores/);
  assert.equal(readFileSync(arq, "utf8"), "# sem marcadores\n");
});

test("construir exporta a interface com o exportador do Hefestus", { timeout: 120000 }, () => {
  const d = distribuicaoTemporaria({ comHefestus: true });
  novoProjeto(d.raiz, "ola", { ...NOVO, nome: "Olá", interface: true });
  assert.ok(existsSync(join(d.raiz, "fabrica/projetos/ola/interface.hefestus")));
  const r = construir(d.raiz, "ola");
  assert.equal(r.ok, true);
  assert.ok(existsSync(join(d.raiz, "fabrica/projetos/ola/saida/ola/src-tauri")));
});
