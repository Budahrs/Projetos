---
id: "prj-fabrica"
tipo: "project-dna-3v"
projeto: "Fábrica"
---

# DNA 3V — Fábrica

## Visão Atual

<!-- dna-atual:inicio -->
_Gerada por `npm run fabrica -- dna`. Não edite este bloco: ele é refeito a cada execução._

- **Id:** `prj-fabrica` · **versão** 0.1.0 · **tipo** pilar
- **Autoria:** Sampietro, colaboradores do Hefestus · licença Apache-2.0
- **Arquivos versionados:** 11 (449 KB) · **arquivos de teste:** 1
- **Reutilização:** 2 peça(s) do catálogo usada(s) · 3 capacidade(s) oferecida(s)
- **Verificação:** 0 erro(s), 0 aviso(s)

| Usa | Relação | Travado em | Motivo |
| --- | --- | --- | --- |
| `capacidade/hefestus/catalogo@^0.1.0` | depende_de | 0.1.0 | resolver e travar as dependências dos projetos |
| `capacidade/hefestus/cli@^2.1.0` | reutiliza | 2.1.0 | criar a interface e construir o programa sem um segundo exportador |

| Oferece | Versão | Usada por |
| --- | --- | --- |
| `capacidade/fabrica/projetos` — Cria projetos com projeto.json e DNA 3V; registra uso de peças (usar) e trava versões. | 0.1.0 | — |
| `capacidade/fabrica/verificar-projeto` — Confere contrato, dependências, lock, DNA e arquivos declarados de um projeto. | 0.1.0 | prj-fenix |
| `capacidade/fabrica/dna` — Refaz a Visão Atual do DNA 3V preservando o que pessoas escreveram. | 0.1.0 | — |
<!-- dna-atual:fim -->

## Visão Pretendida

Construção de programas, integração de módulos e gestão de projetos: projeto.json, Project DNA, dependências travadas e construção pelo exportador do Hefestus.

## Visão Reconstruída

_Escrita por pessoas (ou por IA com revisão). Nunca gerada nem sobrescrita._

## Requisitos e identidade

_Requisitos, público, identidade visual e o que não pode mudar._

## Decisões

| Data | Decisão | Motivo |
| --- | --- | --- |
