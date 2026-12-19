# CoachApp V2 — memória do projeto

App web para personal trainer. React + Vite + Firebase (Auth + Realtime Database +
Storage). **Não existe backend próprio** — o navegador fala direto com o Firebase, e
quem protege os dados são as regras do Realtime Database.

A única exceção é `netlify/functions/lembretes-suplementos.mjs`, uma função agendada
que envia os push de suplementação. Ela existe porque com o app fechado nada no
celular acorda no horário — ver `netlify/LEIA-ME.md`.

Deploy: Netlify (`netlify.toml` já faz build e o redirect de SPA).
Versão do app exibida ao usuário: **2.7.0** (ver `src/lib/novidades.js`).
Identidade visual e navegação: `docs/design/redesign-2027.md`.

---

## Como rodar

```bash
npm install
npm run dev      # Vite em :5173
npm run build    # gera dist/
```

Precisa de um `.env` na raiz (não versionado) com as 7 chaves de `.env.example`.
Sem ele o Firebase não conecta — `src/firebase.js` lê tudo de `import.meta.env`.

Não há testes automatizados no build, nem linter ou typecheck. Para ver e testar
telas sem Firebase: `npx vite --config previa/vite.config.js` (porta 5199) sobe o app
com o banco simulado em memória (`previa/dados.js`, cinco alunos). Com ela no ar,
`node previa/testes/fluxos-redesign.mjs` confere todas as abas nas três larguras e as
gravações principais.

---

## Os três papéis

| Papel | Como entra | Onde vive |
|---|---|---|
| **Personal** | cria a própria conta em `/cadastro-personal` | `/personal/*` |
| **Aluno** | o personal cadastra e entrega **código de acesso + senha**; o aluno nunca cria conta sozinho | `/aluno/*` |
| **Admin (master)** | conta separada, listada em `admins/{uid}` | `/admin/*` |

O papel vem de `users/{uid}.role`. O admin **não tem registro em `users/`** de
propósito — por isso as rotas `/admin` ficam fora do gate de login em `App.jsx` e
quem autoriza é o `GuardAdmin`, lendo `admins/{uid}`.

Primeiro acesso do aluno: `perfil.precisaTrocarSenha` trava a aplicação inteira na
tela `CriarSenha` até ele definir a senha dele.

---

## Rotas (`src/App.jsx`)

```
/                       login (ou redireciona pro painel do papel)
/cadastro-personal      cadastro do personal
/ficha/:codigo          ficha pública — o aluno preenche SEM estar logado
/admin/login            login do master
/admin                  painel master
/admin/personals        lista de personais
/admin/alunos           todos os alunos da plataforma — só consulta
/admin/personals/:id    ficha de um personal (plano, limite, status)
/admin/suporte          chat de suporte com os personais
/personal/*             painel do personal (abas por estado, não por URL)
/personal-aluno/:id     ficha completa de um aluno
/personal-treino/:id    editor de treino de um aluno
/aluno/*                painel do aluno (abas por estado)
```

Dentro de `/personal` e `/aluno` as abas não são rotas, mas **moram na URL**
(`?aba=treino`), por `src/components/useAbaNaUrl.js`: cada troca entra no histórico e
o "voltar" do celular volta de aba (até o redesign 2027 era `useState` e o voltar
fechava o app). Trocar de aba descarta os outros parâmetros, como o `sup` do link de
notificação.

---

## Abas

**Personal** (`src/pages/personal/PersonalHome.jsx`, 985 linhas)
Início · Alunos · Financeiro · Chat · Templates · Avaliação física · Meu treino ·
Suplementação · Meu plano · Ajuda do app · Configurações

**Aluno** (`src/pages/aluno/AlunoHome.jsx`)
**Início** · Treino · Evolução · Check-in · Suplementação · Pagamentos · Chat · Configurações

A aba padrão é `inicio` (era `treino`). No desktop, as teclas 1–7 trocam de aba —
só navegam, e são ignoradas quando o foco está num campo de texto.

**Ficha do aluno** (`src/pages/personal/AlunoDetalhe.jsx`)
Perfil · Avaliação física · Fotos · Diário · Suplementos · Feedback · Relatórios ·
Treinos antigos

---

## Modelo de dados (Realtime Database)

Tudo na raiz, indexado por uid. As regras estão em `firebase-regras/database.rules.json`
e **precisam ser coladas no console do Firebase à mão** — o repositório não as publica.

| Nó | Conteúdo |
|---|---|
| `users/{uid}` | perfil: `role`, `nome`, `personalId`, `codigo`, `email`, `foto`, `cpf`, `precisaTrocarSenha` |
| `personals/{uid}` | `alunos/{alunoUid}`, `meusTemplates`, `codigoFicha`, chave PIX |
| `admins/{uid}` | `true` para quem é master (só escrita pelo console) |
| `planos/{personalId}` | `plan`, `planStatus`, `studentLimit`, `planExpiresAt` |
| `adminLogs` | auditoria de toda alteração de plano |
| `codigos/{codigo}` | `{ alunoUid, email, personalId }` — leitura pública, é o login do aluno |
| `cpfs/{cpf}` | trava um CPF por aluno |
| `linksFicha/{codigo}` / `fichas/{personalId}` | ficha pública de pré-cadastro |
| `treinos/{alunoUid}` | plano ativo |
| `treinosHistorico/{alunoUid}` | planos arquivados ao salvar um novo |
| `execucoes/{alunoUid}` | cada série concluída (só o aluno escreve) + `sessaoId` e `treinoIdx` opcionais |
| `sessoes/{alunoUid}/{sessaoId}` | `treinoIdx`, `treinoNome`, `inicioEm`, `fimEm`, `status`, `encerradaPor`, `seriesFeitas`, `seriesTotal`, `dia` |
| `feedbacks/{alunoUid}` | feedback por exercício (dor, carga pesada) |
| `avaliacoes/{alunoUid}` | avaliação física (só o personal escreve) |
| `fotosProgresso/{alunoUid}` | fotos antes/depois |
| `anexos` / `anexosDados/{alunoUid}` | metadado e conteúdo base64, separados de propósito |
| `diario/{alunoUid}` | check-in privado — **só o aluno lê** |
| `diarioCompartilhado/{alunoUid}` | o que o aluno decide mostrar ao personal |
| `suplementos/{alunoUid}` | rotina: dose, frequência, `lembrete{ativo,horarios,antecedencia,cobrar}` |
| `suplementosTomados/{alunoUid}/{dia}/{supId}` | `estado` (tomado\|parcial\|nao_tomado), `vezes`, `ts`, `retroativo` |
| `cobrancas/{alunoUid}` | `valor`, `vencimento`, `status`, `tipo`, `pagamento{data,obs,comprovante}`, `validadaEm`, `validadaPor`, `motivoRecusa` |
| `chats/{conversaId}` | `conversaId` = os dois uids concatenados; a regra usa `.contains(auth.uid)` |
| `presenca/{uid}` | online/visto por último, via `onDisconnect` |
| `notificacoes/{uid}` | sino do topo (aviso interno, não é push) |
| `pushSubs/{uid}/{aparelho}` | inscrição de push: `endpoint`, `p256dh`, `auth`, `tz` |
| `lembretesEnviados/{uid}/{dia}` | o que já foi enviado — é o que impede repetir |
| `users/{uid}/notificacoes` | `suplementos` (liga/desliga) e `silenciarAte` |
| `config/suporteUid` | uid da conta de suporte |

### Decisões de segurança que não devem ser desfeitas

- **`planos/` fica fora de `users/`.** No Realtime Database, `.write` num nó pai vale
  para todos os filhos e regra de filho não revoga. Como o personal precisa escrever
  no próprio `users/{uid}`, um campo `plan` ali seria gravável por ele — daria
  auto-promoção a Pro pela API. Está documentado em `src/lib/planos.js`.
- **`diario` e `diarioCompartilhado` são nós separados** porque a regra precisa
  distinguir o que é privado do que foi compartilhado; não dá para fazer isso com um
  campo dentro do mesmo nó.
- **`fichas/{personalId}/{fichaId}` aceita escrita anônima só para criar**
  (`!data.exists() && newData.exists()`), nunca ler ou alterar — é o aluno preenchendo
  deslogado.
- **Limitação conhecida e assumida:** as regras do Storage não enxergam o campo
  `compartilhado` (serviços diferentes). Tornar um registro privado esconde da tela do
  personal, mas não invalida uma URL que ele já copiou. Fechar isso exige Cloud
  Functions com URL assinada → plano Blaze. Está escrito em `firebase-regras/LEIA-ME.md`.

---

## Diretrizes vigentes

Decisões do responsável pelo projeto. Valem acima de qualquer trecho antigo deste
documento que as contradiga. **Status: registradas; implementação ainda NÃO
autorizada** — não codificar nada daqui sem pedido explícito.

### Firebase Storage: desabilitado e nunca usado (17/12/2026)

- **O fato.** O Storage nunca foi usado neste projeto e está desabilitado (o console
  exige upgrade de plano). Toda tentativa de envio de arquivo sempre falhou em
  produção. Os trechos que dizem "as novas fotos vão para o Storage" e a pendência
  sobre publicar `storage.rules` descrevem um estado que nunca existiu.
- **Sem upgrade.** Não fazer upgrade do Firebase nem trocar de plano sem necessidade
  comprovada. Nenhuma função crítica depende do Storage; o único dano real era de
  comunicação (o comprovante), e isso se resolve sem o serviço.
- **A chave.** `VITE_STORAGE_ATIVO`, com padrão `false` quando ausente. Lida em UM
  ponto de `src/lib/`. Habilitar o Storage um dia deve ser ligar a chave, não mudar
  código. É conveniência de interface, não proteção.
- **Chave desligada: ocultar o envio.** Foto de perfil, fotos de progresso (e a aba
  quando estiver vazia), foto do check-in, imagem do exercício e o campo de
  comprovante. O app não oferece o que o ambiente não entrega.
- **Sem Base64 como alternativa.** Nenhuma dessas funções cai para base64 no banco.
  Fotos que já estejam salvas continuam sendo exibidas: oculta-se o envio, não o que
  já existe.
- **Comprovante com a chave ligada.** Tentar o envio ANTES de registrar o pagamento;
  se falhar, oferecer "tentar de novo" ou "informar sem comprovante". O aluno nunca é
  obrigado a anexar. Motivo: depois de `em_analise` não há como anexar depois.
- **Mensagens de falha de envio** na linguagem de quem usa. "Confira as regras do
  Storage" é mensagem de desenvolvedor: fica só no console.
- **Limite de tempo de envio (~20 s): NÃO implementar antes de validar a
  compatibilidade com a versão atual do Firebase SDK** (`maxUploadRetryTime` e
  `maxOperationRetryTime`, ou o equivalente). Era memória, não medição.
- **Changelog.** O histórico de `src/lib/novidades.js` não se reescreve, inclusive a
  entrada de setembro que menciona o comprovante.

## Regras de negócio que importam

- **Pagamento é informado, não processado.** O PIX acontece fora do app. O aluno copia a
  chave, paga pelo banco e volta para tocar em "Já paguei" — isso só muda o status para
  `em_analise`. Quem confirma que o dinheiro entrou é o personal. Quatro estados, em
  `src/lib/cobrancas.js`: `pendente` → `em_analise` → `pago` | `recusado`.
- **A trava contra pagamento duplicado é do banco, não da tela.** A regra de
  `cobrancas/$aluno/$cobranca` só aceita a transição partindo de `pendente` ou
  `recusado`. Entre duas requisições simultâneas, a segunda encontra `em_analise` e é
  recusada pelo servidor. O `disabled` do botão é conforto, não garantia.
- **O aluno não escreve `status: 'pago'`.** As regras validam campo a campo: valor,
  vencimento, tipo e `criadaEm` são imutáveis para ele, e `validadaEm`, `validadaPor` e
  `motivoRecusa` só aceitam escrita do personal. Antes de Set/2026 o nó inteiro era
  gravável pelo aluno — dava para se marcar como pago pelo DevTools e destravar o treino.
- **Filtro de cobrança mora numa lib só** (`src/lib/filtroCobrancas.js`). Três telas
  filtram cobrança; com um `filter` inline em cada uma, "vencida" passaria a significar
  coisas diferentes em cada canto.
- **Na lista do Financeiro, a identidade é `aid + '/' + cid`.** O `cid` só é único
  dentro do nó de cada aluno, e aquela lista mistura todos — com `key={cid}` o React
  deixava linhas velhas no DOM ao filtrar, e a recusa aberta de um aluno abria a de
  outro.
- **Os números da Home são reais.** Frequência vem de `frequenciaDoMes` (dias
  treinados sobre os previstos pelo personal em `treinos/{uid}.diasSemana`); sem esse
  campo vira média semanal, e a tela diz qual das duas está mostrando. A evolução de
  carga é `evolucaoDeCarga`: média do ganho percentual POR EXERCÍCIO desde a primeira
  vez — somar kg misturaria agachamento com rosca e o número diria mais sobre quais
  exercícios a pessoa faz do que sobre a evolução dela. Sem base, o bloco não aparece.
- **O cartão do topo é ferro liso, não foto** (era gradiente com textura até o
  redesign 2027). Não há banco de imagens no projeto, e um `<img>` externo quebraria
  offline e no primeiro carregamento. O estado do dia é um filete colorido à esquerda.
- **A Home tem UM foco por vez.** `src/lib/painel.js` decide qual é, e a tela só
  desenha. Inadimplência vence o treino: com a mensalidade vencida o treino está
  bloqueado, e oferecer "Começar treino" para quem vai bater numa parede é pior do
  que não oferecer nada.
- **Nada aparece duas vezes na mesma tela.** O que já é o foco não vira linha na
  lista; o que já tem botão na lista não vira atalho (a comparação é pela ABA de
  destino, não pelo id — os ids não batem de propósito). E o aviso flutuante de
  suplemento não aparece no Início, onde a dose já está listada.
- **Bloco sem conteúdo não aparece**, e nada anuncia que está vazio.
- **NÃO REGISTRADO ≠ NÃO TOMADO.** É a regra que sustenta a tela de suplementação.
  A ausência de registro nunca é convertida em falha: `nao_registrado` não é um valor
  gravado, é a falta de declaração. Até Set/2026 `historico()` fazia
  `cumpridas > 0 ? 'parcial' : 'falhou'`, e quem tomava mas esquecia de abrir o app
  via × "não tomou" no histórico e a adesão despencando.
- **A adesão é sobre o que foi informado**, não sobre o calendário: dose sem registro
  fica fora do percentual e aparece contada ao lado. Contar o silêncio como falha
  mentia para baixo; contar como acerto mentiria para cima. Parcial vale meia dose,
  e a tela diz isso.
- **Toda escrita de dose passa por `src/lib/doses.js`**, em `runTransaction`. Quatro
  telas registram dose e cada uma fazia `update({ vezes: feitas + 1 })` lendo um
  estado React possivelmente velho — dois toques rápidos liam o mesmo `feitas`. Agora
  a conta é do servidor, e o duplo toque é inofensivo de verdade.
- **Registrar e corrigir são a mesma ação** (`FolhaDose`), para hoje e para qualquer
  dia passado. Separar em dois fluxos faria a correção parecer exceção quando é rotina.
- **Push exige servidor, e é por isso que existe uma função no Netlify.** Nenhuma API
  do navegador agenda uma notificação para si mesma com o app fechado (Notification
  Triggers nunca saiu de teste). A função roda de minuto em minuto e envia; a decisão
  do que enviar mora em `src/lib/lembretes.js`, testável sem servidor nem celular.
- **O fuso vem do aparelho, não do servidor.** `pushSubs.tz` é gravado na inscrição e
  aplicado em `agoraNoFuso()`. Sem isso um aluno em Brasília receberia às 02:00.
- **`lembretesEnviados` é gravado ANTES do envio.** Se gravar depois e a escrita
  falhar, a próxima passagem repete a notificação — e quem recebe a mesma cobrança de
  minuto em minuto desliga tudo. Perder um lembrete é melhor que repetir sem parar.
- **Teto de 2 avisos por dose por dia**: o principal e uma cobrança 60 min depois.
  Sem resposta, a dose fica `não registrada` — o app nunca marca "não tomou".
- **A notificação não marca a dose.** Fazer isso exigiria credencial de escrita do
  Firebase dentro do service worker. Ela abre o app na dose, e o registro acontece lá.
- **No iPhone, push só existe com o app na tela de início** (iOS 16.4+). Regra da
  Apple; `push.js` detecta e explica em vez de falhar em silêncio.
- **O admin vê a plataforma, não o conteúdo dela.** As regras liberam para ele
  `users`, `personals`, `planos` e `adminLogs` — mais `presenca` e `config`, que são
  de qualquer autenticado. Cobrança, treino, execução, avaliação, diário e
  suplementação ficam restritos ao par personal↔aluno e o admin **não lê**, de
  propósito: são dados de saúde e de dinheiro de terceiros. Todo número do painel
  sai desses nós; o que não sai, não é estimado — está escrito no cabeçalho de
  `src/lib/admin.js`.
- **O MRR do painel é projeção, não caixa.** Não existe em lugar nenhum do banco um
  registro de pagamento DA PLATAFORMA — só o estado atual de cada assinatura. O
  número é `Pro ativos × preço`, e a tela diz isso embaixo dele. Faturamento de
  verdade (histórico, mês a mês, quem pagou quando) exige um nó novo que ninguém
  escreve hoje.
- **Não há ação administrativa sobre aluno.** A lista existe para consulta e busca.
  Bloquear um aluno ou trocá-lo de personal exigiria escrita em `users/{aluno}`,
  que hoje só o próprio aluno e o personal dele podem fazer. Abrir isso ao admin é
  mudança de arquitetura, não de tela — e o rodapé da tela explica isso a quem
  procurar o botão.
- **"Em atraso" e "vencida" são coisas diferentes** e a tela não pode misturá-las:
  `past_due` é uma marca que o admin põe à mão na ficha; `vencida` é a data que
  passou sozinha. Por isso o número diz "marcados em atraso" — senão "0 em atraso"
  ao lado de "1 assinatura vencida" parece contradição.
- **O número do alerta fica num selo, separado do texto**, então o texto concorda
  com ele: `alertas()` carrega as duas formas e escolhe. Sem isso a tela escrevia
  "1 assinaturas vencidas". O detalhe embaixo é neutro ao número, para servir a 1 e
  a 20 sem uma terceira variação.
- **`rotuloAcesso()` é o único lugar que monta o selo de último acesso.** As duas
  listas mostravam o mesmo dado e cada uma escrevia o seu: as duas diziam "1 dias",
  e quem nunca entrou era "Nunca entrou" numa e "Nunca visto" na outra.
- **Ctrl+K só abre a busca.** Nenhuma tecla executa ação administrativa: bloquear
  ou mudar plano por engano não tem desfazer.
- **As classes do painel são `.adm-*`.** A casca antiga (`.admin-wrap`, `.admin-topo`,
  `.admin-nav`, `.admin-cards`, `.admin-mrr`…) foi removida do CSS junto com a tela
  que a usava. O que sobrou de `.admin-*` é só o que a ficha do personal ainda usa.
- **Sessão de treino é quem responde "o aluno treinou?".** `sessoes/{aluno}` guarda
  qual treino, de quando até quando e quantas séries. A regra, em `src/lib/sessoes.js`:
  **dia treinado = sessão concluída OU que atingiu metade das séries**. Uma série solta
  não conta. Vale para frequência, sequência, treinos no mês, calendário, heatmap e o
  "sem treinar há N dias" do personal — todos passam por `diasQueContam()`.
- **EXCEÇÃO deliberada:** o `treinouHoje` do lembrete de suplemento pós-treino
  (`lib/lembretes.js` e a função do Netlify) **continua** olhando qualquer execução do
  dia. Quem fez meio treino também precisa do pós-treino; negar a dose por causa de uma
  régua de frequência seria confundir duas perguntas diferentes.
- **Dia antigo, sem sessão nenhuma, continua contando por qualquer execução.** É o
  histórico de quem usava o app antes das sessões existirem — apagá-lo zeraria a
  sequência das pessoas por uma mudança técnica. Provado em
  `previa/testes/equivalencia.mjs`, que compara a função nova com a antiga.
- **O ciclo anda a partir do que foi feito, não do índice gravado.**
  `proximoIndice()` = treino da última sessão que conta, + 1. Antes só avançava em
  "Finalizar"; quem fechava o app ficava preso no mesmo treino para sempre. Sessão
  parcial abaixo da metade não avança: começar o B e desistir não manda para o C.
- **As letras do ciclo mostram o que aconteceu, nunca a posição.** `i < idxCiclo`
  pintava de verde um treino que a pessoa nunca fez. Os estados (`feito`, `meio`,
  `vazio`) saem de `estadosDoCiclo()`, sobre a volta atual — que termina quando um
  `treinoIdx` se repete, olhando de trás para frente. A regra do "desde a última vez
  que o A começou" não cobre quem pula treino ou faz A → C → B.
- **`.tr-passo.agora` é contorno, não preenchimento.** O treino de hoje pode já ter
  sido feito, e um fundo bordô sólido apagaria o verde embaixo.
- **O progresso é da sessão, não do dia.** `feitas` era montado por
  `exercício + série` sobre todas as execuções do dia: fazer supino no B marcava o
  supino do C. Execução antiga sem `sessaoId` entra na PRIMEIRA sessão do dia — em
  todas traria o bug de volta, em nenhuma sumiriam os vistos de quem estava treinando
  quando a atualização chegou.
- **Escolher o treino do dia vem LIGADO.** `permiteEscolha` ausente = permite; o
  personal bloqueia desmarcando no editor. O editor só grava o campo quando é
  bloqueio: gravar `false` por padrão tirava a escolha do aluno toda vez que um plano
  antigo fosse aberto e salvo.
- **Sessão esquecida fecha sozinha**, em `runTransaction`: aberta há mais de 4 horas
  ou de um dia anterior vira `parcial`/`concluida` com `encerradaPor: 'automatico'`.
  Transação porque dois aparelhos abertos fechariam a mesma sessão duas vezes, e a
  segunda escrita estragaria o `fimEm` da primeira. `fimEm` é a última série, não a
  hora em que o app foi reaberto.
- **Marcar série não espera o servidor.** A chave vem de `push(ref)` no cliente, a
  escrita vai sem `await` e o Firebase enfileira — na academia sem sinal a tela andava
  parada e a pessoa tocava de novo. A trava de duplo toque tem duas barreiras: o que
  está no banco e o que está em voo (`useRef`), porque o estado só chega no render
  seguinte.
- **NÃO existe chave determinística de execução** (`dia_exercício_série`). O mesmo
  exercício pode aparecer duas vezes no dia (treino A e B), e nome de exercício aceita
  caracteres que o Firebase proíbe em chave (`.`, `#`, `$`, `[`, `]`, `/`).
- **Campo de formulário nunca abaixo de 16px.** Menos que isso faz o Safari do iPhone
  dar zoom ao focar, e quem lança carga no meio do treino tira o zoom a cada série.
  Onde a densidade importa, aperta-se o padding — nunca a fonte.
- **A lista de conversas usa `limitToLast(30)` por conversa.** Baixar o histórico
  inteiro de 40 alunos a cada abertura do app não se paga por uma prévia. O preço é o
  contador saturar: acima de 30 a tela mostra "30+", e diz isso em vez de inventar um
  número. "Sem resposta" não é "não lida" — dá para ter lido e ainda dever resposta.
- **Bloqueio por inadimplência.** Cobrança vencida (`vencida(c)` em `src/lib/util.js`)
  → `bloqueado = true` → a aba Meu Treino vira um aviso. `vencida()` continua contando
  a cobrança em análise como devida, de propósito: se informar o pagamento destravasse,
  o botão "Já paguei" seria a chave do cadeado.
- **Carga só sobe pelo aluno.** Se ele lança peso abaixo do plano, o app pergunta o
  motivo e isso aparece na aba Feedback do personal ("Carga abaixo do plano").
- **Ciclo A/B/C.** O plano é `{ nome, lista: [dias], indiceAtual }`. "Terminei por hoje"
  avança `indiceAtual`. O aluno só troca o treino do dia se o personal permitir.
- **Limite de alunos.** `podeCriarAluno()` em `src/lib/planos.js`: Free = 4, Pro = 999.
  A checagem é de interface — barra a tela, não a API.
- **Cadastro do aluno usa um app Firebase secundário** (`getDatabase(secApp)` em
  `PersonalHome.jsx`) para criar a conta sem deslogar o personal.
- **CPF é a chave anti-duplicata**, não o e-mail. Aluno sem e-mail próprio recebe um
  e-mail interno e fica com `semRecuperacao: true`.
- **Fotos:** *(desatualizado: o Storage nunca funcionou, ver "Diretrizes vigentes")*
  as novas iam para o Storage; as antigas são base64 dentro do banco.
  `ehBase64()` em `src/lib/fotos.js` distingue as duas.

---

## Onde fica cada coisa

**`src/lib/` — a lógica pura, sem React.** É aqui que se mexe primeiro.

| Arquivo | Assunto |
|---|---|
| `treinoModel.js` | formato canônico de treino/exercício + migração dos formatos antigos |
| `evolucao.js` | dias treinados, sequência, recordes, heatmap, conquistas |
| `avaliacao.js` | anamnese, PAR-Q, dobras, bioimpedância, IMC, RCQ, composição |
| `suplementos.js` | rotina do dia, aderência, sequência, próxima dose |
| `planos.js` | planos comerciais, status e log de admin |
| `ficha.js` / `cpf.js` | ficha pública e validação de CPF |
| `anexos.js` / `fotos.js` / `medidas.js` | arquivos e medidas |
| `atividades.js` | check-in de atividade (tempo, distância) |
| `cobrancas.js` | estados da cobrança, o que é informável, selos e rótulos |
| `painel.js` | o que a Home do aluno mostra, em que ordem, e as ações rápidas |
| `admin.js` | listas da plataforma, visão geral, alertas, busca global e logs |
| `sessoes.js` | sessão de treino: criar, fechar, dia treinado, ciclo e letras |
| `conversas.js` | lista de conversas do personal: prévia, não lidas, filtros |
| `lembretes.js` | quando notificar uma dose: fuso, dias, antecedência, anti-spam |
| `doses.js` | escrita da dose, em transação — o único lugar que grava |
| `push.js` | inscrição de push do navegador e o caso do iPhone |
| `filtroCobrancas.js` | busca, status, período, faixa de valor, ordenação e totais |
| `tours.js` / `novidades.js` | tutorial de primeiro acesso e changelog in-app |
| `presenca.js` / `notify.js` / `util.js` | presença, notificações, formatação |

**`src/components/`** — Layout (lateral escura ≥1100 px, trilho de ícones no tablet, barra inferior + "Mais" no celular; itens com `barra`/`grupo`/`curto`), useAbaNaUrl, MarcaAuth (painel do login), Chat, TreinoDoDia, ExecucaoTreino,
EditorExercicios, FormAvaliacao, Evolucao, Suplementacao (+ subpasta), Anexos, Tour,
Novidades, Heatmap, LineChart, Icones.

**`src/styles.css`** — ~4070 linhas, CSS puro, sem framework. Os valores de cor e fonte espelham `src/estilos/tokens.css` (ferro `#1B1714`, giz `#F5F3EF`, couro `#E7DCCB`, vinho `#7A1628`; Hanken Grotesk no texto, Archivo estreito nos números). As seções "redesign 2027" ficam no fim do arquivo.

---

## Convenções do código

- **Tudo em português**: nomes de variáveis, funções, componentes e comentários.
- Comentários explicam **por quê**, não o quê — e vários registram decisões de
  arquitetura. Não apague ao refatorar.
- Estado do Firebase com `onValue`, sempre com cleanup no `useEffect`.
- Sem TypeScript, sem PropTypes, sem biblioteca de estado. React puro + hooks.
- Mensagens de commit: uma linha, em português, descrevendo o efeito para quem usa
  ("Bolinha no lugar do botao, e 'Terminei por hoje' destrava o ciclo"), não o arquivo
  mexido.

---

## Para publicar uma novidade no app

Acrescente um bloco **no topo** de `NOVIDADES` em `src/lib/novidades.js` com uma versão
nova. Cada item aceita `para: 'aluno'` ou `para: 'personal'`. Quem entra vê tudo que
saiu desde a última visita. Conta nova não vê nada — recebe o tutorial.

---

## Histórico do projeto

45 commits, de 19/07/2026 a 02/09/2026. As fases:

1. **Jul/19–21 — base.** V2 completa, templates do personal, financeiro com cobranças
   recorrentes, credenciais para variáveis de ambiente, redesign com sidebar, ciclo A/B/C.
2. **Jul/28 — redesign premium** e templates como pacote de treinos.
3. **Ago/05–10 — estrutura de dados.** Linhas de série e bi-set, Storage para fotos,
   ficha de cadastro, diário do aluno, chat com presença e recibo de leitura, CPF como
   chave.
4. **Ago/17–22 — usabilidade.** Autocomplete de exercícios, tela do aluno virou lugar de
   treinar (não painel de estatísticas), feedback por exercício, tutorial de primeiro
   acesso, suplementação com aviso flutuante, treino próprio do personal.
5. **Ago/23 — camada comercial.** Painel master, planos, chat de suporte.
6. **Ago/30–Set/02 — acompanhamento.** Avaliação física completa (anamnese, dobras,
   bioimpedância), anexos, check-in com atividade, série como linha de tabela,
   Evolução e Suplementação viraram telas de acompanhamento.

Os repositórios `Ccoachapp` e `coachapp-backend` são o MVP de julho, congelados;
`coachapp` está vazio. **Só este repositório tem código vivo.**

---

## Estado atual

`main` e a branch `claude/code-coach-repository-6j37zm` estão no mesmo commit.
Confira com `git log --oneline -1 origin/main` — esta linha envelhece rápido.

O que foi entregue depois da V2 original (Set/2026), em ordem:
pagamentos com "Já paguei" e quatro estados → filtros de cobrança →
lembretes de suplementação por push → "não registrado ≠ não tomado" →
Home do aluno → painel WIGO ADMIN → campos de 16px → lista de conversas →
marcar série sem sinal → sessão de treino.

O painel do admin não gerou entrada em `novidades.js`: o changelog é lido por aluno
e por personal, e nenhum dos dois viu nada mudar. O admin não tem registro em
`users/`, então nunca vê a tela de novidades.

---

## Pendente de ação manual no console do Firebase

As regras do repositório **não são publicadas pelo deploy**. Depois de subir esta
versão, cole no console, senão o fluxo de pagamento quebra:

1. **Realtime Database → Regras** → `firebase-regras/database.rules.json`.
   Sem isso o aluno continua podendo se marcar como pago pelo DevTools; com a versão
   nova do app e a regra antiga, tudo funciona (a regra antiga é mais permissiva).
2. **Storage → Regras** *(não se aplica enquanto o Storage estiver desabilitado;
   ver "Diretrizes vigentes")* → `firebase-regras/storage.rules`, que ganhou o caminho
   `comprovantes/{alunoUid}`. Sem isso o envio do comprovante falha — e só ele: o
   código trata a falha e registra o pagamento mesmo assim.

3. **Três variáveis no Netlify** para os lembretes de suplementação:
   `VITE_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `FIREBASE_SERVICE_ACCOUNT`.
   Passo a passo em `netlify/LEIA-ME.md`. Sem elas o app mostra "Os lembretes
   ainda não foram configurados neste servidor" e o resto funciona igual; o log
   da função nomeia qual variável está faltando.

4. **Realtime Database → Regras** de novo, se você publicou antes de 13/09/2026:
   `suplementosTomados` ganhou validação de campo (`estado`, `vezes`, `ts`,
   `retroativo`). Sem ela o app funciona, mas nada impede um campo inválido.

5. **Realtime Database → Regras**, o nó novo `sessoes`. **É a mais importante da
   lista:** sem ela o aluno não consegue gravar sessão nenhuma. O app não quebra — cai
   no comportamento antigo —, mas escolher o treino, retomar de onde parou, as letras
   do ciclo e o "dia treinado" ficam todos sem efeito.

6. **Realtime Database → Regras** mais uma vez, pelo painel do admin: `presenca`
   ganhou `.read` no nível do nó para quem está em `admins/`. Antes só
   `presenca/$uid` era legível, e regra de filho não permite ler o pai — o painel
   levava PERMISSION_DENIED ao carregar "último acesso". Sem essa regra o admin
   ainda funciona: as listas mostram `—` na coluna e a Visão geral avisa que os
   números de acesso estão sem base. Nenhum dado novo fica exposto: qualquer
   autenticado já lia `presenca/$uid` um a um.
