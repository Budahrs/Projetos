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

```bash
npm run catalogo -- buscar "recortar imagem"
```

```bash
npm run fabrica -- usar gestor-sprites "capacidade/biblioteca/recortar@^1.0.0" --motivo "não reescrever o recorte"
```

Monte a interface (editor, ou `node hefestus/ferramentas/hefestus-cli.mjs lote fabrica/projetos/gestor-sprites/interface.hefestus passos.json`) e construa:

```bash
npm run fabrica -- construir gestor-sprites
```

O programa sai em `fabrica/projetos/<slug>/saida/` (fora do Git). O que o projeto criou e outros podem reaproveitar vai em `capacidades` no `projeto.json`; depois:

```bash
npm run catalogo -- gerar && npm run fabrica -- dna
```

Outros comandos: `listar`, `travar [projeto]`, `verificar [projeto]`. O exemplo completo é [`projetos/ola-mundo`](projetos/ola-mundo/).

## Estado

Implementado e testado (`fabrica/testes/`): novo, usar, travar, verificar, dna (preserva o texto humano) e construir (pelo exportador do Hefestus). O instalador final (`npm run instalador` na pasta de saída) depende de Rust/Tauri e não foi testado aqui.
