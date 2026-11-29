// Fênix: auditoria (contratos, duplicatas, obsoletos, portabilidade) e arquivar/restaurar sem perder nada.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { auditar, arquivar, restaurar, registro } from "../fenix.mjs";
import { gerarCatalogo } from "../../hefestus/ferramentas/catalogo.mjs";
import { distribuicaoTemporaria, projetoComCapacidade } from "../../fabrica/testes/apoio.mjs";

async function distribuicaoAuditavel() {
  const d = distribuicaoTemporaria();
  d.escrever("fabrica/LEIA.md", "pilar\n");
  projetoComCapacidade(d);
  d.json("catalogo/catalogo.json", await gerarCatalogo(d.raiz));
  return d;
}

test("distribuição em ordem: nenhum erro", async () => {
  const d = await distribuicaoAuditavel();
  const r = await auditar(d.raiz);
  assert.deepEqual(r.erros, []);
  assert.equal(r.resumo.projetos, 1);
});

test("acha duplicatas, séries numeradas, cópias e caminhos de máquina; respeita as intencionais", async () => {
  const d = await distribuicaoAuditavel();
  d.escrever("docs/a.txt", "mesmo conteúdo\n"); d.escrever("docs/b.txt", "mesmo conteúdo\n");
  d.escrever("LEIA-ME-01.md", "antigo\n"); d.escrever("LEIA-ME-02.md", "novo\n");
  d.escrever("relatorio (1).pdf", "x");
  d.escrever("notas.md", "abrir C:\\Users\\fulano\\Documentos e ../l-seed/central.py\n");
  d.escrever("icones/a.png", "ícone"); d.escrever("icones/b.png", "ícone");
  d.json("fenix/fenix.config.json", { formato: "fenix.config", ignorar: [], duplicatasIntencionais: [["icones/*"]] });
  const r = await auditar(d.raiz);
  assert.deepEqual(r.duplicatas.map(x => x.arquivos), [["docs/a.txt", "docs/b.txt"]]);
  assert.ok(r.obsoletos.some(o => o.arquivo === "LEIA-ME-01.md" && o.motivo.includes("LEIA-ME-02.md")));
  assert.ok(r.obsoletos.some(o => o.arquivo === "relatorio (1).pdf"));
  assert.ok(!r.obsoletos.some(o => o.arquivo === "LEIA-ME-02.md"));
  const port = r.avisos.filter(a => a.tipo === "portabilidade").map(a => a.mensagem).join("\n");
  assert.match(port, /caminho de usuário do Windows/);
  assert.match(port, /\.\.\/l-seed/);
  assert.deepEqual(r.erros, [], "tudo isso é aviso, não erro");
});

test("erros de contrato, catálogo desatualizado e falta de licença", async () => {
  const d = await distribuicaoAuditavel();
  d.json("fabrica/projetos/quebrado/projeto.json", { formato: "distribuicao.projeto", id: "prj-quebrado" });
  d.escrever("fabrica/projetos/biblioteca/somar.mjs", "mudou\n");
  writeFileSync(join(d.raiz, "LICENSE"), "");
  const { rmSync } = await import("node:fs"); rmSync(join(d.raiz, "NOTICE"));
  const tipos = (await auditar(d.raiz)).erros.map(e => e.tipo);
  for (const t of ["projeto", "integridade", "autoria"]) assert.ok(tipos.includes(t), t);
});

test("arquivar move sem apagar e restaurar devolve o mesmo conteúdo", async () => {
  const d = await distribuicaoAuditavel();
  d.escrever("velho/manual.md", "conteúdo original\n");
  const a = arquivar(d.raiz, "velho/manual.md", { motivo: "substituído", agora: new Date("2026-11-29T10:15:00Z") });
  assert.match(a.id, /^arq-20261129101500-[0-9a-f]{4}$/);
  assert.equal(existsSync(join(d.raiz, "velho/manual.md")), false);
  assert.equal(readFileSync(join(d.raiz, ".fenix/arquivo", a.id, "velho/manual.md"), "utf8"), "conteúdo original\n");
  assert.equal((await auditar(d.raiz)).resumo.arquivados, 1);
  restaurar(d.raiz, "velho/manual.md");
  assert.equal(readFileSync(join(d.raiz, "velho/manual.md"), "utf8"), "conteúdo original\n");
  assert.deepEqual(registro(d.raiz).map(r => r.acao), ["arquivar", "restaurar"]);
  assert.throws(() => restaurar(d.raiz, a.id), /nada arquivado/);
});

test("arquivar e restaurar recusam o que poderia perder dados", async () => {
  const d = await distribuicaoAuditavel();
  d.escrever("pasta/x.md", "um\n");
  assert.throws(() => arquivar(d.raiz, "pasta/x.md", {}), /motivo/);
  assert.throws(() => arquivar(d.raiz, "../fora.md", { motivo: "x" }), /não existe nesta distribuição/);
  assert.throws(() => arquivar(d.raiz, ".", { motivo: "x" }), /não se arquiva/);
  const a = arquivar(d.raiz, "pasta", { motivo: "pasta inteira" });
  d.escrever("pasta/x.md", "outro\n");
  assert.throws(() => restaurar(d.raiz, a.id), /já existe/);
  const { rmSync } = await import("node:fs"); rmSync(join(d.raiz, "pasta"), { recursive: true });
  writeFileSync(join(d.raiz, ".fenix/arquivo", a.id, "pasta/x.md"), "adulterado\n");
  assert.throws(() => restaurar(d.raiz, a.id), /hash não confere/);
});
