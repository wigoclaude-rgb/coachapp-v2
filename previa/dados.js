/*
  Base de teste da prévia local. NÃO vai para o banco: o vite.config desta pasta
  troca o firebase pelos dublês, e estes dados só vivem na memória da aba.

  Os formatos seguem o que o app grava de verdade (sessoes.js, cobrancas.js,
  avaliacao.js). Um formato inventado aqui faria uma tela parecer certa na
  prévia e quebrar em produção.
*/
const DIA = 86400000
const MIN = 60000
const agora = Date.now()
const iso = t => new Date(t).toISOString().slice(0, 10)
const hojeISO = iso(agora)

/* Gerador determinístico — a prévia precisa abrir igual toda vez, senão
   comparar captura antes/depois vira ruído. */
let semente = 7
const acaso = () => (semente = (semente * 16807) % 2147483647) / 2147483647

const PLANO = {
  nome: 'Hipertrofia — fase 2', indiceAtual: 0, diasSemana: 4,
  lista: [
    { nome: 'Treino A — Superiores', exercicios: [
      { nome: 'Supino reto com barra', descanso: 90, grupo: 'Peito',
        linhas: [{ reps: '10-12', carga: '80' }, { reps: '10', carga: '80' },
                 { reps: '8', carga: '85' }, { reps: '8', carga: '85' }] },
      { nome: 'Puxada frontal', descanso: 60, grupo: 'Costas',
        linhas: [{ reps: '12', carga: '55' }, { reps: '12', carga: '55' }, { reps: '10', carga: '60' }] },
      { nome: 'Desenvolvimento com halteres', descanso: 60, grupo: 'Ombros',
        linhas: [{ reps: '12', carga: '18' }, { reps: '10', carga: '20' }, { reps: '10', carga: '20' }] },
      { nome: 'Rosca direta', descanso: 45, grupo: 'Bíceps',
        linhas: [{ reps: '12', carga: '30' }, { reps: '12', carga: '30' }] }
    ] },
    { nome: 'Treino B — Inferiores', exercicios: [
      { nome: 'Agachamento livre', descanso: 120, grupo: 'Pernas',
        linhas: [{ reps: '10', carga: '100' }, { reps: '10', carga: '100' }, { reps: '8', carga: '110' }] },
      { nome: 'Leg press 45°', descanso: 90, grupo: 'Pernas',
        linhas: [{ reps: '12', carga: '220' }, { reps: '12', carga: '220' }, { reps: '10', carga: '240' }] },
      { nome: 'Cadeira flexora', descanso: 60, grupo: 'Posterior',
        linhas: [{ reps: '12', carga: '45' }, { reps: '12', carga: '45' }] }
    ] },
    { nome: 'Treino C — Core e condicionamento', exercicios: [
      { nome: 'Prancha', descanso: 45, grupo: 'Core', linhas: [{ reps: '45s', carga: '' }, { reps: '45s', carga: '' }] },
      { nome: 'Remada curvada', descanso: 60, grupo: 'Costas',
        linhas: [{ reps: '10', carga: '60' }, { reps: '10', carga: '60' }, { reps: '10', carga: '60' }] }
    ] }
  ]
}

/* Histórico de treino: N semanas, ~`ritmo` dias por semana, carga subindo
   devagar. Gera execuções E sessões, como o app grava desde a 2.6.0. */
function historico(semanas, ritmo, ultimoHaDias = 1) {
  const execucoes = {}, sessoes = {}
  let n = 0, idx = 0
  for (let d = semanas * 7; d >= ultimoHaDias; d--) {
    if (acaso() > ritmo / 7) continue
    const inicio = agora - d * DIA - (60 + Math.floor(acaso() * 120)) * MIN
    const treino = PLANO.lista[idx % PLANO.lista.length]
    const progresso = 1 + (semanas * 7 - d) / (semanas * 7) * 0.12
    const sid = 'S' + String(n).padStart(4, '0')
    let t = inicio, feitas = 0, total = 0
    treino.exercicios.forEach(ex => ex.linhas.forEach((l, i) => {
      total++
      if (acaso() < 0.06) return
      feitas++; t += 3 * MIN
      const base = Number(l.carga) || 0
      execucoes['E' + String(n++).padStart(5, '0')] = {
        exercicio: ex.nome, serie: i + 1, ts: t, sessaoId: sid, treinoIdx: idx % PLANO.lista.length,
        peso: base ? Math.round(base * progresso / 2.5) * 2.5 : '', reps: ''
      }
    }))
    sessoes[sid] = {
      treinoIdx: idx % PLANO.lista.length, treinoNome: treino.nome, inicioEm: inicio, fimEm: t,
      status: feitas >= total ? 'concluida' : 'parcial', encerradaPor: 'aluno',
      seriesFeitas: feitas, seriesTotal: total, dia: iso(inicio)
    }
    idx++
  }
  return { execucoes, sessoes, proximo: idx % PLANO.lista.length }
}

const ALUNOS = [
  { id: 'ALUNO1', nome: 'Willyam Souza', codigo: 'AL01K9', objetivo: 'Hipertrofia', sexo: 'M', semanas: 10, ritmo: 4, ultimo: 1 },
  { id: 'ALUNO2', nome: 'Beatriz Lima', codigo: 'BL22QX', objetivo: 'Emagrecimento', sexo: 'F', semanas: 8, ritmo: 3.5, ultimo: 0 },
  { id: 'ALUNO3', nome: 'Carlos Mendes', codigo: 'CM77RT', objetivo: 'Condicionamento', sexo: 'M', semanas: 6, ritmo: 2, ultimo: 9 },
  { id: 'ALUNO4', nome: 'Daniela Prado', codigo: 'DP31MN', objetivo: 'Hipertrofia', sexo: 'F', semanas: 12, ritmo: 5, ultimo: 2 },
  { id: 'ALUNO5', nome: 'Eduardo Faria', codigo: 'EF09HZ', objetivo: 'Reabilitação de joelho', sexo: 'M', semanas: 3, ritmo: 2.5, ultimo: 4 }
]

const users = {
  PERS1: { role: 'personal', nome: 'Ana Ribeiro', email: 'ana@exemplo.com',
           chavePix: 'ana@exemplo.com', telefone: '', foto: '', cref: '012345-G/SP' }
}
const personals = { PERS1: { alunos: {}, codigoFicha: 'FICHA1' } }
const treinos = {}, execucoes = {}, sessoes = {}, cobrancas = {}, avaliacoes = {}
const presenca = { PERS1: { online: true, visto: agora } }

ALUNOS.forEach((a, k) => {
  users[a.id] = { role: 'aluno', nome: a.nome, personalId: 'PERS1', codigo: a.codigo,
                  email: a.id.toLowerCase() + '@exemplo.com', objetivo: a.objetivo, sexo: a.sexo,
                  nascimento: (1985 + k * 3) + '-0' + (k + 2) + '-14', telefone: '', foto: '' }
  personals.PERS1.alunos[a.id] = { nome: a.nome, codigo: a.codigo, criadoEm: agora - a.semanas * 7 * DIA }
  const h = historico(a.semanas, a.ritmo, a.ultimo)
  treinos[a.id] = { ...JSON.parse(JSON.stringify(PLANO)), indiceAtual: h.proximo, criadoEm: agora - 20 * DIA }
  execucoes[a.id] = h.execucoes
  sessoes[a.id] = h.sessoes
  presenca[a.id] = { online: k === 1, visto: agora - (a.ultimo + 0.2) * DIA }

  // Cobranças: meses passados pagos; o mês atual varia por aluno para a tela
  // de Financeiro ter os quatro estados de cobrancas.js.
  const c = {}
  for (let m = 3; m >= 1; m--) {
    c['C' + m] = { valor: 220, vencimento: iso(agora - m * 30 * DIA), status: 'pago', tipo: 'mensalidade',
                   criadaEm: agora - (m * 30 + 5) * DIA, pagamento: { data: agora - m * 30 * DIA }, validadaEm: agora - m * 30 * DIA, validadaPor: 'PERS1' }
  }
  const atual = ['pendente', 'em_analise', 'pendente', 'pago', 'recusado'][k]
  const venc = k === 2 ? iso(agora - 6 * DIA) : iso(agora + (k + 2) * DIA)
  c.C0 = { valor: 220, vencimento: venc, status: atual, tipo: 'mensalidade', criadaEm: agora - 8 * DIA,
           ...(atual === 'em_analise' ? { pagamento: { data: agora - DIA, obs: 'Pix pelo Nubank' } } : {}),
           ...(atual === 'recusado' ? { motivoRecusa: 'Valor não entrou na conta' } : {}) }
  cobrancas[a.id] = c

  // Duas avaliações por aluno, a segunda melhor — Evolução corporal precisa de série.
  const peso0 = a.sexo === 'M' ? 86 : 68
  avaliacoes[a.id] = {
    AV1: { ts: agora - 60 * DIA, tipo: 'inicial', personalId: 'PERS1',
           medidas: { peso: peso0, altura: a.sexo === 'M' ? 178 : 165, cintura: peso0 * 1.02, quadril: peso0 * 1.15, braco: 35 },
           resumo: { peso: peso0, imc: +(peso0 / 3.1).toFixed(1), percentualGordura: a.sexo === 'M' ? 22.4 : 29.1 } },
    AV2: { ts: agora - 12 * DIA, tipo: 'reavaliacao', personalId: 'PERS1',
           medidas: { peso: peso0 - 3.2, altura: a.sexo === 'M' ? 178 : 165, cintura: peso0 * 0.97, quadril: peso0 * 1.12, braco: 36.5 },
           resumo: { peso: peso0 - 3.2, imc: +((peso0 - 3.2) / 3.1).toFixed(1), percentualGordura: a.sexo === 'M' ? 19.8 : 26.7 } }
  }
})

export const DADOS = {
  users, personals, treinos, execucoes, sessoes, cobrancas, avaliacoes, presenca,
  suplementos: { ALUNO1: {
    s1: { nome: 'Creatina', dose: '5 g', vezes: 1, ativo: true, frequencia: 'diario',
          lembrete: { ativo: true, horarios: ['08:00'], antecedencia: 0, cobrar: true } },
    s2: { nome: 'Whey protein', dose: '30 g', vezes: 1, ativo: true, frequencia: 'pos_treino' }
  } },
  suplementosTomados: { ALUNO1: {} },
  chats: {
    PERS1_ALUNO1: {
      m1: { de: 'ALUNO1', texto: 'Oi Ana, o supino reto tá pegando no ombro', ts: agora - 2 * 3600000 },
      m2: { de: 'PERS1', texto: 'Vou trocar por halteres, pode ser?', ts: agora - 3600000, lidaEm: agora - 3500000, lidaPor: 'ALUNO1' }
    },
    PERS1_ALUNO2: {
      m1: { de: 'ALUNO2', texto: 'Mandei o comprovante do Pix de dezembro', ts: agora - 20 * MIN }
    }
  },
  feedbacks: { ALUNO1: { f1: { exercicio: 'Supino reto com barra', tipo: 'dor', texto: 'Ombro direito', ts: agora - 2 * DIA } } },
  diario: { ALUNO1: {} }, diarioCompartilhado: { ALUNO1: {} },
  anexos: { ALUNO1: {} }, notificacoes: { ALUNO1: {}, PERS1: {} }, treinosHistorico: { ALUNO1: {} },
  fotosProgresso: {}, fichas: { PERS1: {} },
  planos: { PERS1: { plan: 'pro', planStatus: 'active', studentLimit: 999 } },
  config: { suporteUid: '' }
}

/* Tutoriais dados como vistos: a captura precisa mostrar a tela, não o balão.
   Para ver um tutorial na prévia, use o "?" do topo (ele força a exibição). */
const toursVistos = new Proxy({}, { get: () => true })
export const PERFIL_ALUNO = { ...DADOS.users.ALUNO1, tours: toursVistos }
export const PERFIL_PERSONAL = { ...DADOS.users.PERS1, tours: toursVistos }
