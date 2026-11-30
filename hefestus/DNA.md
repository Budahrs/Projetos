---
id: "prj-hefestus"
tipo: "project-dna-3v"
projeto: "Hefestus"
---

# DNA 3V — Hefestus

## Visão Atual

<!-- dna-atual:inicio -->
_Gerada por `npm run fabrica -- dna`. Não edite este bloco: ele é refeito a cada execução._

- **Id:** `prj-hefestus` · **versão** 2.1.0 · **tipo** pilar
- **Autoria:** Sampietro, colaboradores do Hefestus · licença Apache-2.0 · origem rsampietro-code/programas
- **Arquivos versionados:** 538 (35510 KB) · **arquivos de teste:** 65
- **Reutilização:** 0 peça(s) do catálogo usada(s) · 7 capacidade(s) oferecida(s)
- **Verificação:** 0 erro(s), 0 aviso(s)

| Oferece | Versão | Usada por |
| --- | --- | --- |
| `capacidade/hefestus/armazem` — Guarda peças com versão, hash, deduplicação, consumidores, exportação e importação. | 2.1.0 | — |
| `capacidade/hefestus/versoes` — Versões semânticas e faixas (^, ~, >=) para resolver dependências. | 2.1.0 | — |
| `capacidade/hefestus/cli` — Cria e edita projetos .hefestus pelo terminal (novo, lote, resumo, html, ligacoes, exportar-programa). | 2.1.0 | prj-fabrica |
| `capacidade/hefestus/mcp` — Servidor MCP para IAs montarem programas com as mesmas ferramentas da CLI. | 2.1.0 | — |
| `capacidade/hefestus/exportar-programa` — Exporta um projeto .hefestus como programa de mesa (Tauri) com ligações dos comandos. | 2.1.0 | prj-ola-mundo |
| `capacidade/hefestus/catalogo` — Catálogo central: gerar, buscar (Hefestus Primeiro) e resolver referências com faixa de versão. | 0.1.0 | prj-fabrica, prj-fenix |
| `capacidade/hefestus/banco-peca` — Exporta uma peça com dependências e valida contribuições (integridade, licença, segurança). | 0.1.0 | prj-fenix |
<!-- dna-atual:fim -->

## Visão Pretendida

Biblioteca de ferramentas, catálogo, reutilização e testes; inclui o editor visual (Designer + Visual Script), a CLI, o servidor MCP e o exportador de programas.

## Visão Reconstruída

_Escrita por pessoas (ou por IA com revisão). Nunca gerada nem sobrescrita._

## Requisitos e identidade

_Requisitos, público, identidade visual e o que não pode mudar._

## Decisões

| Data | Decisão | Motivo |
| --- | --- | --- |
