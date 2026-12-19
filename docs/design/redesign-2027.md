# Redesign 2027 — direção de produto e design system

Autorizado em 19/12/2026 para **interface e experiência**. Fora do escopo, e
dependendo de autorização à parte: regras do Firebase, banco, Netlify, publicação
em produção, e as diretrizes do Storage registradas no `CLAUDE.md` (o redesign não
esconde nem acrescenta envio de arquivo — cada campo de foto continua onde estava).

## O que estava errado (medido nas capturas da versão 2.6.0)

| Problema | Onde | Por que importa |
|---|---|---|
| Kit genérico de SaaS: Inter, cards brancos iguais, rótulo em CAIXA ALTA acima de tudo | todas as telas | nada diz "CoachApp"; a hierarquia some porque tudo tem o mesmo peso |
| No celular, 8 a 11 destinos escondidos atrás de um menu ☰ | casca dos dois papéis | o aluno usa o app na academia, com uma mão: dois toques para chegar no treino |
| Aba é estado local: o "voltar" do Android fecha o app | AlunoHome, PersonalHome | o gesto mais comum do celular faz a coisa errada |
| Menu do personal com 11 itens planos, misturando trabalho, biblioteca e conta | sidebar do personal | "Meu treino" ao lado de "Financeiro" obriga a ler a lista inteira |
| Financeiro abre num formulário de lançar cobrança | Financeiro | o trabalho diário é conferir pagamentos; lançar é ocasional |
| Treino no desktop: tabela esticada por 1.100 px | aba Treino | carga e repetição ficam longe do nome do exercício |

## Direção: ferro, couro e vinho

O mundo do produto é a academia de quem leva treino a sério: anilha de ferro,
pegada de couro, giz, a prancheta do treinador. As quatro cores pedidas saem daí,
cada uma com um trabalho:

| Token | Hex | Trabalho |
|---|---|---|
| `--ferro` | `#1B1714` | texto principal e a moldura do app (barra lateral, modo treino) |
| `--giz` | `#F5F3EF` | fundo das páginas — off-white neutro, não creme |
| `--papel` | `#FFFEFC` | superfície de leitura (listas, painéis) |
| `--couro` | `#E7DCCB` | o bege: seleção, destaque secundário, a "sua" informação |
| `--vinho` | `#7A1628` | ação principal e o que é urgente. Só isso. |

Erro (`#B42318`) é um vermelho-laranja de propósito: se fosse o vinho, "excluir"
e "começar treino" pareceriam a mesma coisa.

**Tipografia.** Hanken Grotesk no texto e na interface (lê bem em 14–16 px, tem
algarismos tabulares). Archivo, no eixo de largura condensado e peso alto, só para
**números**: carga, repetições, dinheiro, percentual. É o único lugar onde o
design levanta a voz — o número é o que a pessoa veio ver. Títulos em Archivo de
largura normal.

**Rótulos** em frase normal, cinza, 13 px. Nada de CAIXA ALTA espaçada acima de
cada bloco: era o principal sinal de template.

**Raios por hierarquia:** 6 px (campo, selo), 10 px (painel), 16 px (folha,
destaque). Painel sem sombra, só linha; sombra só no que flutua (menu, folha, aviso).

## Navegação

| Largura | Casca |
|---|---|
| ≥ 1024 px | barra lateral escura (ferro), itens agrupados por assunto |
| 640–1023 px | trilho de ícones de 76 px com o nome embaixo |
| < 640 px | barra superior fina + **barra inferior** com 4 destinos e "Mais" |

- **Aluno:** Início · Treino · Evolução · Chat na barra; Check-in, Suplementação,
  Pagamentos e Configurações em "Mais".
- **Personal:** Início · Alunos · Financeiro · Chat na barra; o resto em "Mais".
  Na lateral, grupos: *Trabalho* (Início, Alunos, Chat, Financeiro),
  *Biblioteca* (Templates, Avaliação física), *Você* (Meu treino, Suplementação),
  *Conta* (Meu plano, Ajuda do app, Configurações).
- Selo de algo escondido em "Mais" sobe para o próprio "Mais" — senão a dose
  pendente fica invisível no celular.
- **A aba vai para a URL** (`?aba=`), com entrada no histórico: o "voltar" volta
  de aba. O link de notificação (`?aba=suplementos&sup=ID`) continua funcionando.

## Abordagens consideradas

1. **Reescrever tudo sobre `src/components/ui`** (o design system 3.0 que nenhuma
   tela usa). Mais limpo no fim, mas é um big bang em 15 mil linhas sem testes:
   uma regressão no meio não teria como ser isolada. Descartada como estratégia
   única.
2. **Trocar só as cores.** Barato e seguro, mas não é o que foi pedido.
3. **Escolhida — em camadas.** (a) os tokens antigos passam a apontar para os
   novos, então as 650 classes existentes mudam de identidade sem trocar de nome;
   (b) casca nova (navegação) para os dois papéis; (c) as telas de mais uso são
   reestruturadas uma a uma, cada uma num commit. Cada camada é verificável
   sozinha e reversível sozinha.

## Regras que o redesign não toca

Todas as de `CLAUDE.md`, em especial: um foco por vez na Home (`painel.js`),
nada duas vezes na tela, bloco vazio não aparece, campo nunca abaixo de 16 px,
"não registrado ≠ não tomado", bloqueio por inadimplência, seletores dos tours
(`src/lib/tours.js`) — classes alvo de tour não são renomeadas sem atualizar o tour.

## Verificação

`previa/` sobe o app com o Firebase substituído por um dublê em memória
(`npx vite --config previa/vite.config.js`, porta 5199). Os dados de
`previa/dados.js` nunca chegam ao banco. Capturas em 1440, 820 e 390 px.

## Auditoria de UI/UX (19/12/2026)

Passada com as regras da skill **ui-ux-pro-max** (141 diretrizes de UX, em ordem
de prioridade: acessibilidade, toque, desempenho, layout, tipografia). O sistema
visual que ela gera sozinha para "app de personal trainer" é laranja e verde
sobre fundo escuro — **não foi adotado**: a paleta ferro, couro e vinho foi
decisão do responsável pelo projeto, e a própria skill diz que as sugestões
dela não passam por cima disso. O que se usou foram as regras e o checklist.

Medido por `previa/testes/auditoria-ux.mjs` em 20 telas, 390 e 1440 px:

| Medida | Antes | Depois |
|---|---|---|
| Alvos de toque abaixo do mínimo | 183 | 3* |
| Campos sem nome para leitor de tela | 2 telas | 0 |
| Texto abaixo de 12 px | 65 | 0 |
| Ícones decorativos lidos pelo leitor de tela | 374 | 0 |
| Telas sem exatamente um `h1` | 6 | 0 |
| Telas com rolagem lateral | 1 | 0 |

\* As letras do ciclo (A/B/C): desenho de 36 px, área de toque de 44 px por
`::after`, conferida com `elementFromPoint`.

Decisões:

- **44 px no celular, 24 px no computador.** No celular o critério é o polegar
  no meio do treino; no computador, o mínimo do WCAG 2.5.8. A fonte nunca
  encolhe para caber: cresce a área, ou o vão entre peças diminui (calendário).
- **A bolinha da série tem 44 px de verdade.** Dentro da célula da tabela o
  `::after` não recebe o toque (medido), e é o botão mais tocado do app.
- **Ícone é `aria-hidden` por padrão** (`Icones.jsx`). Botão só de ícone leva
  `aria-label`; a auditoria confere que nenhum ficou sem nome.
- **Um `h1` por tela:** na casca é o título da barra do topo; "Olá, Ana" virou
  `h2`. Na ficha e no editor, que não têm casca, o `h1` é o nome do aluno.
- **"Pular para o conteúdo"** é o primeiro item do Tab: o menu tem até 11 itens.
- **Aviso de suplemento:** enquanto está aberto, a página ganha 190 px embaixo
  (`:has()`), para o último exercício poder sair de baixo dele.
- **Login, cadastro, configurações e criar senha** ganharam rótulo ligado ao
  campo e `autocomplete`, para o gerenciador de senhas funcionar.

Pendente: os demais formulários (~30 campos em Financeiro, editor de treino,
diário, templates, avaliação) ainda usam `<label>` solto antes do campo. O
leitor de tela anuncia o campo sem nome. Corrigir é mecânico, tela por tela.
