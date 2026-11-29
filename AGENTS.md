# Agente de entrada — leia primeiro

Vale para qualquer IA (Claude, Codex, Gemini e outras) e para pessoas. Este repositório é uma **distribuição independente** com três pilares: **Hefestus** (biblioteca e catálogo), **Fábrica** (construção e gestão de projetos) e **Fênix** (higiene, auditoria e recuperação). Arquitetura: [ARQUITETURA.md](ARQUITETURA.md).

## Antes de qualquer tarefa

1. Rode a auditoria: `npm run fenix -- auditar`. Ela mostra o estado do repositório, erros de contrato e o que está obsoleto ou duplicado.
2. Identifique o projeto: `npm run fabrica -- listar`. Leia o `DNA.md` e o `projeto.json` dele.
3. **Hefestus Primeiro:** antes de criar qualquer coisa, `npm run catalogo -- buscar "<o que precisa>"`. Se existir, use (`npm run fabrica -- usar <projeto> <ref>`). Só crie a lacuna.
4. Para trabalhar na interface ou exportar um programa, leia [`hefestus/AGENTS.md`](hefestus/AGENTS.md) (manual do editor, CLI e MCP).

## Roteamento

| Pedido | Pilar | Comece por |
| --- | --- | --- |
| "Isso já existe?", ferramenta, peça, modelo | Hefestus | `npm run catalogo -- buscar …`, `hefestus/banco-comunidade/README.md` |
| Novo programa, módulo, integração | Fábrica | `npm run fabrica -- novo …`, [fabrica/README.md](fabrica/README.md) |
| Interface, editor, exportar programa | Hefestus (editor) via Fábrica | `hefestus/AGENTS.md` |
| Arrumar, duplicado, obsoleto, recuperar | Fênix | `npm run fenix -- auditar`, [fenix/README.md](fenix/README.md) |

## Regras

1. **Contratos.** Arquivos trocados entre pilares seguem `contratos/*.schema.json`. Use os comandos; não edite `catalogo/catalogo.json`, `projeto.lock.json` nem a Visão Atual do DNA à mão (são gerados).
2. **Nunca apague arquivos originais.** Para tirar algo do caminho: `npm run fenix -- arquivar <caminho> --motivo "…"`. Volta com `restaurar`.
3. **Autoria.** Preserve autores, licença e origem em `projeto.json`, `NOTICE` e nas peças. Código de terceiros só com licença compatível com Apache 2.0.
4. **DNA.** Visão Pretendida, Visão Reconstruída, Requisitos e Decisões são escritas por pessoas: não reescreva; sugestões vão no relatório da tarefa.
5. **Versões.** Conteúdo novo pede versão nova. Mudou dependência? `npm run fabrica -- travar <projeto>`.
6. **Portabilidade.** Nada de caminhos absolutos de máquina, pastas fora do repositório ou serviços obrigatórios.
7. **Verdade verificável.** Diga o que foi testado e o que não foi. Interface pronta não é operação implementada.

## Ao entregar

1. `npm test` (distribuição) e `cd hefestus && npm test` se mexeu no Hefestus.
2. `npm run catalogo -- gerar` se mudou capacidades ou peças; `npm run fabrica -- dna` para atualizar os DNAs.
3. `npm run fenix -- auditar --estrito` sem erros.
4. Commits assinados (`git commit -s`, ver [CONTRIBUTING.md](CONTRIBUTING.md)).
5. Diga o que mudou, como executar, o que foi verificado e as limitações.
