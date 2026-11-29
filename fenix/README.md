# Fênix

Pilar de **organização, higiene, autoauditoria, recuperação e eliminação de redundâncias**. A Fênix só lê e informa; o único comando que mexe em arquivos é `arquivar`, que **move** (nunca apaga) e registra hash e motivo.

```bash
npm run fenix -- auditar
```

| Verificação | Erro (reprova no CI com `--estrito`) | Aviso (nunca reprova) |
| --- | --- | --- |
| Contratos | `distribuicao.json`, `projeto.json`, lock, configuração fora do esquema | — |
| Integridade | catálogo desatualizado, peça da comunidade inválida, dependência sem peça, lock ausente | lock travado numa versão ou conteúdo antigo |
| Redundância | — | arquivos idênticos (por hash); versões antigas sem uso no catálogo |
| Obsoletos | — | nomes de cópia/backup; séries numeradas de documentos (`LEIA-ME-035.md` … `045`) |
| Portabilidade | — | caminhos de usuário de Windows/Linux/macOS, `D:\L-SEED`, dependências de pastas fora do repositório |
| Autoria | falta `LICENSE`/`NOTICE`; código de terceiros sem licença | — |

Opções: `--json` (relatório completo, com listas de duplicatas, obsoletos e versões antigas), `--saida arquivo`, `--estrito`.

## Recuperação

```bash
npm run fenix -- arquivar hefestus/LEIA-ME-035.md --motivo "substituído pelo LEIA-ME-045"
```

```bash
npm run fenix -- arquivados
```

```bash
npm run fenix -- restaurar hefestus/LEIA-ME-035.md
```

O arquivado vai para `.fenix/arquivo/<id>/<caminho original>` e a linha em `.fenix/arquivo/registro.jsonl` guarda id, caminho, hash, motivo e data. `restaurar` confere o hash e recusa se o destino já existir. Arquivar não decide por você: os avisos são **candidatos**; quem decide é uma pessoa.

## Configuração

[`fenix.config.json`](fenix.config.json) ([contrato](../contratos/fenix.schema.json)): `duplicatasIntencionais` (cópias exigidas, como licenças e ícones), `obsoletosAceitos`, `portabilidadeAceita`, `ignorar`. Aceita prefixos de pasta e `*`.

## Estado

Implementado e testado (`fenix/testes/`). Ainda não faz: sobreposição funcional entre ferramentas parecidas (só duplicata exata), arquivamento de versões dentro do banco de peças.
