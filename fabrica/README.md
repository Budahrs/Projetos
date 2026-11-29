# Fábrica

Pilar de **construção de programas, integração de módulos e gestão de projetos**. Cada projeto é uma pasta com:

| Arquivo | Quem escreve | Contrato |
| --- | --- | --- |
| `projeto.json` | `fabrica novo` e `fabrica usar`; pessoas para capacidades e autoria | [`contratos/projeto.schema.json`](../contratos/projeto.schema.json) |
| `projeto.lock.json` | `fabrica travar` (nunca à mão) | [`contratos/lock.schema.json`](../contratos/lock.schema.json) |
| `DNA.md` | Visão Atual: `fabrica dna`. O resto: pessoas | formato DNA 3V ([ARQUITETURA.md](../ARQUITETURA.md)) |
| `interface.hefestus` (opcional) | editor ou CLI do Hefestus | formato do Hefestus |

Os pilares (`hefestus/`, `fabrica/`, `fenix/`) também são projetos; os programas ficam em `fabrica/projetos/<slug>/`.

## Fluxo

```bash
npm run fabrica -- novo gestor-sprites --nome "Gestor de Sprites" --autor "Seu Nome" --descricao "Para que serve" --interface
```

O `novo` já responde com as peças parecidas do catálogo. Para procurar algo específico (`--precisa "…"` no `novo` faz o mesmo):

```bash
npm run fabrica -- sugerir gestor-sprites "recortar imagem"
```

```bash
npm run fabrica -- usar gestor-sprites "capacidade/biblioteca/recortar@^1.0.0" --motivo "não reescrever o recorte"
```

Monte a interface no editor ou com um lote de passos (formato em [`hefestus/AGENTS.md`](../hefestus/AGENTS.md)). Tudo ou nada: se um passo falhar, nada é gravado. A resposta lista os comandos que ainda não fazem nada:

```bash
npm run fabrica -- montar gestor-sprites passos.json
```

Deixe catálogo, locks e DNAs em dia, confira e construa:

```bash
npm run sincronizar && npm run verificar
```

```bash
npm run fabrica -- construir gestor-sprites
```

O programa sai em `fabrica/projetos/<slug>/saida/` (fora do Git). O que o projeto criou e outros podem reaproveitar vai em `capacidades` no `projeto.json`, e entra no catálogo no próximo `sincronizar`.

A qualquer momento, `npm run fabrica -- status [projeto]` mostra o que o projeto usa, oferece, o que está pendente e **o próximo passo**. Outros comandos: `listar`, `travar`, `verificar`, `dna`. O exemplo completo é [`projetos/ola-mundo`](projetos/ola-mundo/).

## Estado

Implementado e testado (`fabrica/testes/`, `testes/fluxo.test.mjs`): novo (com sugestões), sugerir, usar, montar, status, travar, verificar, dna (preserva o texto humano, idempotente) e construir (pelo exportador do Hefestus); `npm run sincronizar` e `npm run verificar`. O instalador final (`npm run instalador` na pasta de saída) depende de Rust/Tauri e não foi testado aqui.
