# Projetos — distribuição Hefestus · Fábrica · Fênix

> **Primeira vez?** Siga o [COMECE_AQUI.md](COMECE_AQUI.md): passo a passo para qualquer pessoa, da instalação ao primeiro programa.

**[▶ Experimente o editor no navegador](https://budahrs.github.io/Projetos/)**, sem instalar nada (os projetos ficam salvos só no seu navegador).

![Designer: desenhe a interface com formas, textos e componentes prontos](docs/imagens/editor-designer.png)

![Código: ligue os objetos da tela a eventos e efeitos com blocos visuais](docs/imagens/editor-codigo.png)

Uma distribuição independente para **construir programas reaproveitando o que já existe**. Roda só com o que está aqui, com Node.js 22+ e sem serviços externos.

| Pilar | Faz | Comece por |
| --- | --- | --- |
| [**Hefestus**](hefestus/) | Biblioteca de ferramentas, catálogo, reutilização e testes; editor visual, CLI e servidor MCP | [`hefestus/COMECE_AQUI.md`](hefestus/COMECE_AQUI.md) |
| [**Fábrica**](fabrica/) | Construção de programas, integração de módulos e gestão de projetos (Project DNA, dependências travadas) | [`fabrica/README.md`](fabrica/README.md) |
| [**Fênix**](fenix/) | Organização, higiene, autoauditoria, recuperação e eliminação de redundâncias, sem apagar originais | [`fenix/README.md`](fenix/README.md) |

Como as partes se encaixam: [ARQUITETURA.md](ARQUITETURA.md). Para IAs e para quem chega agora: [AGENTS.md](AGENTS.md).

## O fluxo

```bash
npm run fabrica -- novo meu-app --nome "Meu App" --autor "Seu Nome" --descricao "Para que serve" --interface
```

O `novo` já mostra o que existe de parecido no catálogo (**Hefestus Primeiro**). Reaproveite:

```bash
npm run fabrica -- usar meu-app "<ref sugerida>" --motivo "por que serve"
```

Monte a interface com um lote de passos (ou no editor) e veja o que ficou sem ligação:

```bash
npm run fabrica -- montar meu-app passos.json
```

Deixe tudo em dia e confira como o CI confere:

```bash
npm run sincronizar && npm run verificar
```

Gere o programa:

```bash
npm run fabrica -- construir meu-app
```

Perdido? `npm run fabrica -- status meu-app` diz o próximo passo.

O editor visual e os testes do Hefestus precisam de `cd hefestus && npm ci && npm run build` (ver o guia). Os comandos da distribuição não precisam de instalação.

## Princípios

**Hefestus Primeiro** (reutilizar antes de criar) · contratos entre módulos · versões e dependências travadas · Project DNA por projeto · autoria e originais preservados · portabilidade · orientação, não bloqueio.

## Licença e contribuição

Código sob a [Apache License 2.0](LICENSE); avisos de terceiros em [NOTICE](NOTICE). Contribuições são bem-vindas: leia [CONTRIBUTING.md](CONTRIBUTING.md) (commits assinados com DCO, `git commit -s`) e o [código de conduta](CODE_OF_CONDUCT.md).

---

**English.** A self-contained distribution with three pillars: **Hefestus** (tool library, catalog, reuse, tests; visual editor, CLI and MCP server), **Fábrica** (building programs, integrating modules, project management with Project DNA and locked dependencies) and **Fênix** (self-audit, hygiene, deduplication and recovery without deleting originals). Reuse before creating: search the catalog first. Docs and UI are in Brazilian Portuguese. Apache 2.0; contributions welcome with DCO sign-off.
