# Projetos — distribuição Hefestus · Fábrica · Fênix

Uma distribuição independente para **construir programas reaproveitando o que já existe**. Roda só com o que está aqui, com Node.js 22+ e sem serviços externos.

| Pilar | Faz | Comece por |
| --- | --- | --- |
| [**Hefestus**](hefestus/) | Biblioteca de ferramentas, catálogo, reutilização e testes; editor visual, CLI e servidor MCP | [`hefestus/COMECE_AQUI.md`](hefestus/COMECE_AQUI.md) |
| [**Fábrica**](fabrica/) | Construção de programas, integração de módulos e gestão de projetos (Project DNA, dependências travadas) | [`fabrica/README.md`](fabrica/README.md) |
| [**Fênix**](fenix/) | Organização, higiene, autoauditoria, recuperação e eliminação de redundâncias, sem apagar originais | [`fenix/README.md`](fenix/README.md) |

Como as partes se encaixam: [ARQUITETURA.md](ARQUITETURA.md). Para IAs e para quem chega agora: [AGENTS.md](AGENTS.md).

## Em cinco comandos

```bash
npm run fenix -- auditar
```

```bash
npm run catalogo -- buscar "exportar programa"
```

```bash
npm run fabrica -- novo meu-app --nome "Meu App" --autor "Seu Nome" --descricao "Para que serve" --interface
```

```bash
npm run fabrica -- usar meu-app "capacidade/hefestus/exportar-programa@^2.1.0" --motivo "gerar o programa de mesa"
```

```bash
npm run fabrica -- construir meu-app
```

O editor visual e os testes do Hefestus precisam de `cd hefestus && npm ci && npm run build` (ver o guia). Os comandos da distribuição não precisam de instalação.

## Princípios

**Hefestus Primeiro** (reutilizar antes de criar) · contratos entre módulos · versões e dependências travadas · Project DNA por projeto · autoria e originais preservados · portabilidade · orientação, não bloqueio.

## Licença e contribuição

Código sob a [Apache License 2.0](LICENSE); avisos de terceiros em [NOTICE](NOTICE). Contribuições são bem-vindas: leia [CONTRIBUTING.md](CONTRIBUTING.md) (commits assinados com DCO, `git commit -s`) e o [código de conduta](CODE_OF_CONDUCT.md).

---

**English.** A self-contained distribution with three pillars: **Hefestus** (tool library, catalog, reuse, tests; visual editor, CLI and MCP server), **Fábrica** (building programs, integrating modules, project management with Project DNA and locked dependencies) and **Fênix** (self-audit, hygiene, deduplication and recovery without deleting originals). Reuse before creating: search the catalog first. Docs and UI are in Brazilian Portuguese. Apache 2.0; contributions welcome with DCO sign-off.
