# Comece aqui

Guia para **qualquer pessoa**: não precisa saber programar para seguir os passos 1 a 5. Cada comando vai num bloco próprio: copie, cole no terminal e aperte Enter.

## O que é isto

Uma oficina para construir programas **reaproveitando peças que já existem**, em vez de começar do zero. Tem três partes:

- **Hefestus** é o almoxarifado: guarda as peças (ferramentas, telas prontas, motores) e o editor visual que desenha programas.
- **Fábrica** é a linha de montagem: cada programa é uma pasta com uma ficha (`projeto.json`) e um diário (`DNA.md`).
- **Fênix** é a faxina: avisa o que está duplicado, velho ou quebrado, e nunca apaga nada sozinha.

## 1. Instale duas coisas (uma vez só)

| Programa | Para quê | Onde baixar |
| --- | --- | --- |
| **Node.js 22 ou mais novo** | Roda os comandos | <https://nodejs.org> (versão "LTS") |
| **Git** (opcional) | Baixa e atualiza o repositório | <https://git-scm.com> |

Sem Git, dá para baixar pelo GitHub: botão verde **Code** › **Download ZIP**, e descompacte.

Para conferir o Node, abra o terminal (Windows: menu Iniciar › "Terminal" ou "PowerShell"; Mac: "Terminal") e rode:

```bash
node --version
```

Deve aparecer `v22` ou maior.

## 2. Baixe o repositório

```bash
git clone https://github.com/Budahrs/Projetos.git
```

```bash
cd Projetos
```

Baixou o ZIP? Abra o terminal **dentro** da pasta descompactada. No Windows, segure Shift, clique com o botão direito na pasta e escolha "Abrir no Terminal".

## 3. Veja se está tudo funcionando

```bash
npm run fabrica -- status
```

Aparece a lista de projetos, cada um com o **próximo passo** recomendado. Não precisa instalar mais nada para os passos 3 a 6.

## 4. Crie seu primeiro programa

Troque o nome, o autor e a descrição pelos seus. Use letras minúsculas e hífen no nome da pasta (`minha-calculadora`).

```bash
npm run fabrica -- novo minha-calculadora --nome "Minha Calculadora" --autor "Seu Nome" --descricao "Soma dois números" --interface
```

A resposta traz a seção **hefestusPrimeiro**: as peças parecidas que já existem ou, se não houver nenhuma, um aviso de que o que você criar será novo. Se alguma peça servir, registre que vai usá-la (copie o `ref` da sugestão):

```bash
npm run fabrica -- usar minha-calculadora "ferramenta/hefestus/criar_elemento@^0.47.2" --motivo "montar a tela"
```

Não sabe o que procurar? Pergunte ao catálogo:

```bash
npm run fabrica -- sugerir minha-calculadora "botão somar"
```

## 5. Monte a tela

Crie um arquivo `passos.json` na pasta do repositório com o conteúdo abaixo. Ele põe um texto e um botão na tela:

```json
[
  { "ferramenta": "criar_elemento", "args": { "tipo": "texto", "x": 40, "y": 30, "propriedades": { "texto": "Minha Calculadora" } } },
  { "ferramenta": "criar_elemento", "args": { "tipo": "botao", "x": 40, "y": 90, "propriedades": { "rotulo": "Somar" } } },
  { "ferramenta": "ligar_evento", "args": { "id": "botao_1", "evento": "onClick", "sinal": "somar" } }
]
```

```bash
npm run fabrica -- montar minha-calculadora passos.json
```

Se um passo der erro, **nada** é gravado: corrija o arquivo e rode de novo. A resposta diz quais botões estão **pendentes**, isto é, aparecem na tela mas ainda não fazem nada (veja "Botão pendente" em [Problemas comuns](#problemas-comuns)).

Prefere desenhar com o mouse? Veja [Editor visual](#editor-visual).

## 6. Deixe em ordem e gere o programa

Atualize o catálogo, as travas de versão e o diário (DNA) de todos os projetos:

```bash
npm run sincronizar
```

Confira se está tudo certo (é a mesma conferência que o GitHub faz):

```bash
npm run verificar
```

Gere o programa:

```bash
npm run fabrica -- construir minha-calculadora
```

O resultado vai para `fabrica/projetos/minha-calculadora/saida/`. Para virar um **instalador** (`.exe`, `.dmg`, `.deb`) é preciso o Rust e os [pré-requisitos do Tauri](https://v2.tauri.app/start/prerequisites/). Depois, dentro da pasta de saída:

```bash
npm install
```

```bash
npm run instalador
```

A geração do instalador **ainda não foi testada** fora da máquina do autor: se tentar, conte como foi numa [issue](https://github.com/Budahrs/Projetos/issues/4).

A qualquer momento, para saber o que fazer:

```bash
npm run fabrica -- status minha-calculadora
```

## Usar com uma IA

Abra a pasta do repositório no Claude Code, Codex ou outra IA que leia arquivos e peça, por exemplo:

> Leia o AGENTS.md e crie um programa que converte temperaturas, reaproveitando o que existir no catálogo.

O [AGENTS.md](AGENTS.md) ensina à IA o caminho: procurar antes de criar, usar os comandos e não apagar nada. Para a IA desenhar telas diretamente pelo servidor MCP do Hefestus, veja a seção 6 de [`hefestus/COMECE_AQUI.md`](hefestus/COMECE_AQUI.md).

## Editor visual

Só quer experimentar? Abra o [editor no navegador](https://budahrs.github.io/Projetos/), sem instalar nada. Para usar com os seus arquivos e a Fábrica, instale localmente:

```bash
cd hefestus
```

```bash
npm ci
```

```bash
npm run build
```

Depois abra o arquivo `hefestus/hephaestus.html` no navegador (duplo clique). O projeto criado no passo 4 fica em `fabrica/projetos/<nome>/interface.hefestus`.

## Manter em ordem

| Quero… | Comando |
| --- | --- |
| Ver o próximo passo de cada projeto | `npm run fabrica -- status` |
| Procurar se algo já existe | `npm run catalogo -- buscar "o que preciso"` |
| Atualizar tudo depois de mexer | `npm run sincronizar` |
| Conferir antes de enviar | `npm run verificar` |
| Ver duplicados, velhos e problemas | `npm run fenix -- auditar` |
| Tirar um arquivo do caminho sem perder | `npm run fenix -- arquivar <caminho> --motivo "por quê"` |
| Trazer de volta | `npm run fenix -- restaurar <caminho>` |

## Problemas comuns

**"node" ou "npm" não é reconhecido.** O Node não está instalado, ou o terminal foi aberto antes da instalação. Instale e abra um terminal novo.

**"catálogo desatualizado".** Rode `npm run sincronizar` e depois `npm run verificar`.

**"projeto não encontrado".** Use o nome da pasta (`minha-calculadora`) ou o id (`prj-minha-calculadora`). `npm run fabrica -- listar` mostra todos.

**"já existe".** Já há um projeto com esse nome. Escolha outro ou use o existente.

**O lote falhou e nada foi gravado.** Algum passo do `passos.json` está errado: o nome da ferramenta, o `id` do elemento ou uma vírgula faltando. A mensagem diz qual. A lista de ferramentas sai em `node hefestus/ferramentas/hefestus-cli.mjs descrever`.

**Botão pendente.** O botão está na tela, mas nenhuma peça sabe o que ele faz. Nomes comuns (`salvar`, `abrir`, `imprimir`, `desfazer`, `ajuda`) são ligados sozinhos. Para o resto, é preciso um motor ou um arquivo de ligações: veja o item 11 de [`hefestus/AGENTS.md`](hefestus/AGENTS.md), ou peça a uma IA.

**No Windows, `&&` dá erro.** O PowerShell antigo não aceita `&&`: rode um comando de cada vez, como neste guia.

## Palavras deste guia

| Palavra | Quer dizer |
| --- | --- |
| **Peça** | Algo reaproveitável guardado no catálogo: ferramenta, tela pronta, motor |
| **Capacidade** | Peça que um projeto oferece para os outros (fica no `projeto.json`) |
| **Catálogo** | A lista de todas as peças, com versão e quem usa (`catalogo/catalogo.json`) |
| **DNA** | O diário do projeto: a parte "Visão Atual" é automática, o resto é escrito por você |
| **Lock (trava)** | Anota a versão exata de cada peça usada, para nada mudar sem você saber |
| **Hefestus Primeiro** | A regra da casa: procurar antes de criar |

## Quer ajudar?

Leia o [CONTRIBUTING.md](CONTRIBUTING.md) e veja as [issues marcadas "boa primeira tarefa"](https://github.com/Budahrs/Projetos/issues?q=is%3Aissue+is%3Aopen+label%3A%22boa+primeira+tarefa%22). Como as peças se encaixam por dentro: [ARQUITETURA.md](ARQUITETURA.md).
