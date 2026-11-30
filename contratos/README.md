# Contratos entre módulos

Os pilares só trocam dados por estes arquivos. Quem produz valida antes de gravar (`exigir`); a Fênix valida de novo.

| Contrato | Arquivo | Produz | Consome |
| --- | --- | --- | --- |
| [`distribuicao`](distribuicao.schema.json) | `distribuicao.json` | pessoas | todos |
| [`projeto`](projeto.schema.json) | `<projeto>/projeto.json` | Fábrica | Hefestus (catálogo), Fênix |
| [`lock`](lock.schema.json) | `<projeto>/projeto.lock.json` | Fábrica (`travar`) | Fábrica, Fênix |
| [`catalogo`](catalogo.schema.json) | `catalogo/catalogo.json` | Hefestus (`catalogo gerar`) | Fábrica, Fênix |
| [`fenix`](fenix.schema.json) | `fenix/fenix.config.json` | pessoas | Fênix |
| peça (`hefestus-armazem`) | `hefestus/banco-comunidade/*.peca.json` | `banco:peca exportar` | catálogo, armazém do editor |

[`contratos.mjs`](contratos.mjs) carrega e valida. O validador é o do Hefestus (subconjunto de JSON Schema: `type`, `const`, `enum`, `pattern`, `required`, `properties`, `additionalProperties`, `items`, `minItems`, `minLength`). Mudança incompatível num contrato pede `versaoFormato` nova.
