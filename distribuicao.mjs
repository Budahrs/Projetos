// Fluxo da distribuição de uma vez só (acima dos três pilares, para nenhum depender do outro em círculo).
//
//   sincronizar   catálogo → locks → DNAs, na ordem certa, gravando só o que mudou; termina com o resumo da Fênix
//   verificar     o mesmo que o CI: catálogo atualizado, projetos sem erro, Fênix sem erro (sai com 1 se houver)
//
// Use depois de qualquer mudança: npm run sincronizar && npm run verificar
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RAIZ, projetos, validar } from "./contratos/contratos.mjs";
import { gravarCatalogo } from "./hefestus/ferramentas/catalogo.mjs";
import { travar, atualizarDNA, status } from "./fabrica/fabrica.mjs";
import { auditar } from "./fenix/fenix.mjs";

const lockDe = p => { try { return readFileSync(join(p.pasta, "projeto.lock.json"), "utf8"); } catch { return null; } };

/** Deixa os arquivos gerados em dia. Projetos fora do contrato ficam de fora (e aparecem nos erros). */
export async function sincronizar(raiz = RAIZ) {
  const { catalogo, mudou } = await gravarCatalogo(raiz);
  const validos = projetos(raiz).filter(p => !validar("projeto", p.projeto).length);
  const locks = [], dnas = [], problemas = [];
  for (const p of validos) {
    try { const antes = lockDe(p); travar(raiz, p, catalogo); if (lockDe(p) !== antes) locks.push(`${p.rel}/projeto.lock.json`); }
    catch (e) { problemas.push(e.message); }
  }
  for (const p of validos) {
    try { if (atualizarDNA(raiz, p, catalogo)) dnas.push(`${p.rel}/DNA.md`); }
    catch (e) { problemas.push(e.message); }
  }
  const fenix = await auditar(raiz);
  const proximos = validos.map(p => { try { const s = status(raiz, p.projeto.id, catalogo); return { projeto: s.projeto, proximo: s.proximo }; } catch (e) { return { projeto: p.projeto.id, proximo: e.message }; } });
  return { catalogo: { pecas: catalogo.pecas.length, mudou }, locks, dnas, problemas, fenix: { erros: fenix.erros, avisos: fenix.resumo.avisos }, proximos };
}

/** O que o CI confere. Não grava nada. */
export async function verificar(raiz = RAIZ) {
  const erros = [];
  const { mudou } = await gravarCatalogo(raiz, { simular: true });
  if (mudou) erros.push("catálogo desatualizado: rode npm run sincronizar");
  const fenix = await auditar(raiz);
  for (const e of fenix.erros) if (!e.mensagem.includes("desatualizado")) erros.push(`${e.tipo}: ${e.mensagem}`);
  return { ok: !erros.length, erros, avisos: fenix.resumo.avisos };
}

async function principal([comando]) {
  if (comando === "sincronizar") {
    const r = await sincronizar();
    console.log(JSON.stringify({ ok: !r.problemas.length && !r.fenix.erros.length, ...r }, null, 2));
    return 0;
  }
  if (comando === "verificar") {
    const r = await verificar();
    console.log(JSON.stringify(r, null, 2));
    if (!r.ok) console.error("\nHá erros. Rode npm run sincronizar e, se continuar, npm run fenix -- auditar para ver os detalhes.");
    return r.ok ? 0 : 1;
  }
  console.log("Comandos: sincronizar | verificar");
  return comando ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  principal(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(`erro: ${e.message}`); process.exit(1); });
