---
id: "prj-fenix"
tipo: "project-dna-3v"
projeto: "Fênix"
---

# DNA 3V — Fênix

## Visão Atual

<!-- dna-atual:inicio -->
_Gerada por `npm run fabrica -- dna`. Não edite este bloco: ele é refeito a cada execução._

- **Id:** `prj-fenix` · **versão** 0.1.0 · **tipo** pilar
- **Autoria:** Sampietro, colaboradores do Hefestus · licença Apache-2.0
- **Arquivos versionados:** 6 (24 KB) · **arquivos de teste:** 1
- **Reutilização:** 3 peça(s) do catálogo usada(s) · 2 capacidade(s) oferecida(s)
- **Verificação:** 0 erro(s), 0 aviso(s)

| Usa | Relação | Travado em | Motivo |
| --- | --- | --- | --- |
| `capacidade/hefestus/catalogo@^0.1.0` | depende_de | 0.1.0 | conferir se o catálogo gravado está atualizado e achar versões sem uso |
| `capacidade/hefestus/banco-peca@^0.1.0` | reutiliza | 0.1.0 | validar as peças do banco da comunidade com as mesmas regras do CI |
| `capacidade/fabrica/verificar-projeto@^0.1.0` | reutiliza | 0.1.0 | auditar projetos com a mesma verificação da Fábrica |

| Oferece | Versão | Usada por |
| --- | --- | --- |
| `capacidade/fenix/auditar` — Relatório de contratos, integridade, duplicatas, obsoletos, versões sem uso, portabilidade e autoria. | 0.1.0 | — |
| `capacidade/fenix/arquivar-restaurar` — Tira arquivos do caminho sem apagar (hash e motivo registrados) e os devolve. | 0.1.0 | — |
<!-- dna-atual:fim -->

## Visão Pretendida

Organização, higiene, autoauditoria, recuperação e eliminação de redundâncias, sem nunca apagar originais.

## Visão Reconstruída

_Escrita por pessoas (ou por IA com revisão). Nunca gerada nem sobrescrita._

## Requisitos e identidade

_Requisitos, público, identidade visual e o que não pode mudar._

## Decisões

| Data | Decisão | Motivo |
| --- | --- | --- |
