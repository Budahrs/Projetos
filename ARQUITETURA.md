# Arquitetura da distribuição

Esta distribuição é independente: roda só com o que está neste repositório, sem o L-SEED, o BRS3 ou qualquer pasta de máquina específica. Tem três pilares que conversam apenas por **arquivos com contrato** (JSON Schema em [`contratos/`](contratos/)).

| Pilar | Pasta | Responsabilidade | Produz | Consome |
| --- | --- | --- | --- | --- |
| **Hefestus** | [`hefestus/`](hefestus/) | Biblioteca de ferramentas, catálogo, reutilização e testes | `catalogo/catalogo.json`, banco de peças | `projeto.json` dos projetos (capacidades e consumidores) |
| **Fábrica** | [`fabrica/`](fabrica/) | Construção de programas, integração de módulos e gestão de projetos | `projeto.json`, `projeto.lock.json`, `DNA.md` de cada projeto, programas exportados | catálogo; editor e exportador do Hefestus |
| **Fênix** | [`fenix/`](fenix/) | Organização, higiene, autoauditoria, recuperação e eliminação de redundâncias | relatório de auditoria; arquivo de recuperação `.fenix/arquivo/` | tudo acima, só para ler |

O editor visual e o exportador de programas continuam em `hefestus/` (onde já funcionam e são testados). A Fábrica os usa pela CLI; não há cópia nem segundo motor.

## Fluxo

```
pedido ──► Fábrica: novo projeto (projeto.json + DNA.md) — já sugere peças parecidas do catálogo
              │
              ├─► Hefestus Primeiro: fabrica sugerir / catalogo buscar ──► fabrica usar <projeto> <ref>
              │        (reutiliza o que existe; só cria o que falta)
              ├─► fabrica montar    → lote na interface .hefestus + comandos pendentes
              ├─► npm run sincronizar → catálogo → locks (versão + hash) → Visão Atual dos DNAs
              ├─► npm run verificar   → o que o CI confere (sem gravar nada)
              ├─► fabrica construir → programa (exportador do Hefestus)
              ├─► fabrica status    → onde está e qual o próximo passo
              │
              ▼
          capacidades novas declaradas no projeto.json ──► catalogo gerar ──► próximo projeto reutiliza
              │
              ▼
          Fênix auditar: duplicatas, obsoletos, contratos, dependências, portabilidade, integridade
          Fênix arquivar/restaurar: nada é apagado; tudo volta
```

## Princípios

1. **Hefestus Primeiro.** Antes de criar, procure no catálogo (`npm run catalogo -- buscar <texto>`). Use o que existe com `fabrica usar`; crie só a lacuna e declare-a como capacidade, para o próximo projeto achar.
2. **Contratos entre módulos.** Cada arquivo trocado entre pilares tem esquema em `contratos/`. Quem produz valida antes de gravar; a Fênix valida tudo de novo.
3. **Versões e dependências.** Toda peça tem versão semântica (`1.4.2`). Projetos pedem faixas (`^1.4.0`); o `projeto.lock.json` fixa versão e hash. Conteúdo diferente exige versão nova; versão em uso não é removida.
4. **Project DNA por projeto** (formato DNA 3V):
   - **Visão Atual**: gerada (`fabrica dna`), só entre os marcadores `dna-atual:inicio/fim`.
   - **Visão Pretendida**, **Visão Reconstruída**, **Requisitos e identidade**, **Decisões**: escritas por pessoas; nunca geradas nem sobrescritas.
5. **Autoria e originais preservados.** `projeto.json` registra autores, licença e origem; peças carregam `origem` e `contribuicao`. A Fênix **nunca apaga**: `arquivar` move para `.fenix/arquivo/` com hash e motivo, e `restaurar` devolve.
6. **Portabilidade.** Sem caminhos absolutos de máquina, sem dependência de pastas fora do repositório, sem serviços obrigatórios. A Fênix aponta o que violar isso.
7. **Orientação, não bloqueio.** Localmente, a Fênix só informa. No CI (`--estrito`), erros de contrato e integridade reprovam o PR; avisos (obsoletos, duplicatas) nunca reprovam.
8. **Simples primeiro.** Um motor (Node.js, sem dependências na raiz) e um monólito modular.

## Identificadores

| Entidade | Formato | Exemplo |
| --- | --- | --- |
| Projeto | `prj-<slug>` | `prj-hefestus` |
| Peça do catálogo | `tipo/programa/id@versão` | `ferramenta/hefestus/criar_elemento@0.47.0` |
| Capacidade de um projeto | `capacidade/<slug>/<id>@<versão>` | `capacidade/fenix/auditar@0.1.0` |
| Arquivamento da Fênix | `arq-<AAAAMMDDhhmmss>-<4 hex>` | `arq-20261129101500-3fa2` |

Um ID nunca é reaproveitado. Relações registradas: `contem` (projeto → capacidade), `depende_de`/`reutiliza` (projeto → peça), `duplica` (arquivo → arquivo, pela Fênix).

## Origem

Os conceitos de DNA 3V, IDs e relações vêm dos contratos F1 do acervo de origem (L-SEED), reimplementados aqui sem depender dele. O Hefestus veio de `rsampietro-code/programas` (ver `hefestus/project.manifest.json`).

## Estado

Ver a seção **Estado** de cada pilar e o [AGENTS.md](AGENTS.md). Nada aqui é declarado pronto sem teste.
