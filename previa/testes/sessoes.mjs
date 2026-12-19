import {
  novaSessao, statusFinal, fracao, contaComoDiaTreinado, aberta, listar,
  deveFecharSozinha, fechamento, proximoIndice, voltaAtual, estadosDoCiclo,
  diasComSessao, execucoesDaSessao, feitasDaSessao, feitasSoltasDeHoje,
  EM_ANDAMENTO, CONCLUIDA, PARCIAL, HORAS_ATE_FECHAR
} from '../../src/lib/sessoes.js'

let ok = 0, mal = 0
const t = (nome, a, b) => {
  const igual = JSON.stringify(a) === JSON.stringify(b)
  if (igual) { ok++; console.log('  ok   ' + nome) }
  else { mal++; console.log(`  FALHA ${nome}\n     esperado: ${JSON.stringify(b)}\n     recebido: ${JSON.stringify(a)}`) }
}

const HORA = 3600000, DIA = 24 * HORA
const AGORA = new Date('2026-10-19T18:00:00').getTime()
const diaDe = ts => new Date(ts).toISOString().slice(0, 10)

/* Atalho: sessão já fechada, com N de M séries. */
const sess = (id, treinoIdx, feitas, total, quando, status, extra = {}) => ({
  id, treinoIdx, treinoNome: 'Treino ' + 'ABCD'[treinoIdx],
  inicioEm: quando, fimEm: quando + HORA,
  status, encerradaPor: 'aluno', seriesFeitas: feitas, seriesTotal: total,
  dia: new Date(quando).toLocaleDateString('sv-SE'), ...extra
})
const mapa = (...ss) => Object.fromEntries(ss.map(s => [s.id, s]))

console.log('\n=== Criar ===')
{
  const s = novaSessao({ id: 'S1', treinoIdx: 2, treinoNome: 'Treino C', seriesTotal: 41, agora: AGORA })
  t('nasce em andamento', s.status, EM_ANDAMENTO)
  t('sem fim', s.fimEm, null)
  t('zero series feitas', s.seriesFeitas, 0)
  t('guarda o total', s.seriesTotal, 41)
  t('guarda o nome do momento', s.treinoNome, 'Treino C')
  t('dia local do inicio', s.dia, new Date(AGORA).toLocaleDateString('sv-SE'))
  t('encerradaPor vazio', s.encerradaPor, null)
  t('idx invalido vira 0', novaSessao({ id: 'x', treinoIdx: undefined, seriesTotal: 1 }).treinoIdx, 0)
}

console.log('\n=== Status e fracao ===')
{
  t('tudo feito = concluida', statusFinal(41, 41), CONCLUIDA)
  t('passou do total = concluida', statusFinal(42, 41), CONCLUIDA)
  t('faltou uma = parcial', statusFinal(40, 41), PARCIAL)
  t('zero series no treino = parcial', statusFinal(0, 0), PARCIAL)
  t('fracao metade', fracao({ seriesFeitas: 20, seriesTotal: 40 }), 0.5)
  t('fracao sem total nao divide por zero', fracao({ seriesFeitas: 5, seriesTotal: 0 }), 0)
  t('fracao nunca passa de 1', fracao({ seriesFeitas: 50, seriesTotal: 40 }), 1)
}

console.log('\n=== Conta como dia treinado ===')
{
  t('concluida conta', contaComoDiaTreinado(sess('a', 0, 41, 41, AGORA, CONCLUIDA)), true)
  t('exatamente 50% conta', contaComoDiaTreinado(sess('b', 0, 20, 40, AGORA, PARCIAL)), true)
  t('49% nao conta', contaComoDiaTreinado(sess('c', 0, 19, 40, AGORA, PARCIAL)), false)
  t('uma serie solta nao conta', contaComoDiaTreinado(sess('d', 0, 1, 41, AGORA, PARCIAL)), false)
  t('em andamento com 60% ja conta', contaComoDiaTreinado(sess('e', 0, 24, 40, AGORA, EM_ANDAMENTO)), true)
  t('em andamento com 10% nao conta', contaComoDiaTreinado(sess('f', 0, 4, 40, AGORA, EM_ANDAMENTO)), false)
  t('sessao ausente nao conta', contaComoDiaTreinado(null), false)
}

console.log('\n=== Fechamento automatico ===')
{
  const recente = sess('r', 0, 5, 40, AGORA - HORA, EM_ANDAMENTO)
  t('aberta ha 1h nao fecha', deveFecharSozinha(recente, AGORA), false)
  const velha = sess('v', 0, 5, 40, AGORA - (HORAS_ATE_FECHAR + 1) * HORA, EM_ANDAMENTO)
  t('aberta ha 5h fecha', deveFecharSozinha(velha, AGORA), true)
  const ontem = { ...sess('o', 0, 5, 40, AGORA - 2 * HORA, EM_ANDAMENTO), dia: '2026-10-18' }
  t('de ontem fecha mesmo com 2h', deveFecharSozinha(ontem, AGORA), true)
  t('ja fechada nao fecha de novo', deveFecharSozinha(sess('x', 0, 40, 40, AGORA - 10 * HORA, CONCLUIDA), AGORA), false)

  const f = fechamento(velha, { seriesFeitas: 25, fimEm: AGORA - 4 * HORA, encerradaPor: 'automatico' })
  t('fechamento automatico vira parcial', f.status, PARCIAL)
  t('guarda quem encerrou', f.encerradaPor, 'automatico')
  t('fimEm e a ultima serie, nao agora', f.fimEm, AGORA - 4 * HORA)
  const fc = fechamento(velha, { seriesFeitas: 40, fimEm: AGORA, encerradaPor: 'automatico' })
  t('automatico com tudo feito vira concluida', fc.status, CONCLUIDA)
}

console.log('\n=== Ciclo ===')
{
  // Ciclo no B (idx 1); aluno escolhe o C (idx 2) e conclui -> proximo e o D (idx 3)
  const s = mapa(sess('s1', 2, 41, 41, AGORA, CONCLUIDA))
  t('escolheu o C e concluiu -> proximo D', proximoIndice(s, 4, 1), 3)

  // Parcial abaixo de 50% nao avanca: fica no indice gravado
  const fraca = mapa(sess('s2', 1, 5, 40, AGORA, PARCIAL))
  t('parcial fraca nao avanca', proximoIndice(fraca, 4, 1), 1)

  // Parcial com 50%+ avanca
  const meia = mapa(sess('s3', 1, 20, 40, AGORA, PARCIAL))
  t('parcial de 50% avanca', proximoIndice(meia, 4, 1), 2)

  // Da a volta
  const ultimo = mapa(sess('s4', 3, 41, 41, AGORA, CONCLUIDA))
  t('ultimo treino volta pro primeiro', proximoIndice(ultimo, 4, 0), 0)

  t('sem sessao nenhuma mantem o indice', proximoIndice({}, 4, 2), 2)
  t('indice fora da faixa e contido', proximoIndice({}, 3, 9), 2)
  t('plano de um treino so', proximoIndice(mapa(sess('s5', 0, 10, 10, AGORA, CONCLUIDA)), 1, 0), 0)
  t('plano vazio nao quebra', proximoIndice({}, 0, 0), 0)

  // A mais recente que CONTA e que manda, nao a mais recente
  const mix = mapa(
    sess('v1', 0, 41, 41, AGORA - 2 * DIA, CONCLUIDA),
    sess('v2', 1, 2, 40, AGORA - DIA, PARCIAL)          // fraca, ignorada
  )
  t('fraca recente nao mascara a concluida anterior', proximoIndice(mix, 4, 0), 1)
}

console.log('\n=== Volta atual do ciclo ===')
{
  const ss = mapa(
    sess('a1', 0, 41, 41, AGORA - 6 * DIA, CONCLUIDA),   // volta anterior
    sess('b1', 1, 41, 41, AGORA - 5 * DIA, CONCLUIDA),   // volta anterior
    sess('a2', 0, 41, 41, AGORA - 2 * DIA, CONCLUIDA),   // volta atual
    sess('b2', 1, 20, 40, AGORA - DIA, PARCIAL)          // volta atual
  )
  t('volta para no indice repetido', voltaAtual(ss).map(s => s.id), ['b2', 'a2'])
  t('volta de uma sessao so', voltaAtual(mapa(sess('u', 0, 1, 1, AGORA, CONCLUIDA))).length, 1)
  t('sem sessoes, volta vazia', voltaAtual({}), [])
}

console.log('\n=== Letras do ciclo ===')
{
  const ss = mapa(
    sess('x1', 0, 41, 41, AGORA - 2 * DIA, CONCLUIDA),   // A: verde
    sess('x2', 1, 5, 40, AGORA - DIA, PARCIAL)           // B: meio
  )
  const e = estadosDoCiclo(ss, 4, { idxDeHoje: 2 })
  t('A concluida = feito', e[0].estado, 'feito')
  t('B parcial fraca = meio', e[1].estado, 'meio')
  t('C nunca feito = vazio', e[2].estado, 'vazio')
  t('D nunca feito = vazio', e[3].estado, 'vazio')
  t('C e o de hoje', e.map(x => x.agora), [false, false, true, false])

  // O que a posicao fazia errado: pintar de verde quem nunca foi feito
  const semNada = estadosDoCiclo({}, 4, { idxDeHoje: 3 })
  t('nada feito: nenhuma letra verde', semNada.filter(x => x.estado === 'feito').length, 0)

  // Refazer o B melhor sobe para verde
  const refez = mapa(
    sess('y1', 1, 5, 40, AGORA - 2 * DIA, PARCIAL),
    sess('y2', 1, 40, 40, AGORA - HORA, CONCLUIDA)
  )
  t('a mais recente do treino manda', estadosDoCiclo(refez, 2, {})[1].estado, 'feito')
}

console.log('\n=== Dias treinados a partir das sessoes ===')
{
  const ss = mapa(
    sess('d1', 0, 41, 41, AGORA - 2 * DIA, CONCLUIDA),
    sess('d2', 1, 2, 40, AGORA - DIA, PARCIAL),          // fraca: nao entra
    sess('d3', 2, 20, 40, AGORA, PARCIAL)                // metade: entra
  )
  const dias = [...diasComSessao(ss)].sort()
  t('so os dias que contam', dias.length, 2)
  t('dia da fraca fica de fora', dias.includes(new Date(AGORA - DIA).toLocaleDateString('sv-SE')), false)
}

console.log('\n=== Progresso separado por sessao ===')
{
  // Mesmo exercicio no B e no C, no mesmo dia
  const sB = sess('sB', 1, 2, 4, AGORA - 3 * HORA, CONCLUIDA)
  const sC = sess('sC', 2, 1, 4, AGORA, EM_ANDAMENTO)
  const ss = mapa(sB, sC)
  const execucoes = {
    e1: { exercicio: 'Supino reto', serie: 1, peso: 80, ts: AGORA - 3 * HORA, sessaoId: 'sB' },
    e2: { exercicio: 'Supino reto', serie: 2, peso: 80, ts: AGORA - 3 * HORA, sessaoId: 'sB' },
    e3: { exercicio: 'Supino reto', serie: 1, peso: 85, ts: AGORA, sessaoId: 'sC' }
  }
  t('B ve so as duas dele', Object.keys(execucoesDaSessao(execucoes, sB, ss)).sort(), ['e1', 'e2'])
  t('C ve so a dele', Object.keys(execucoesDaSessao(execucoes, sC, ss)), ['e3'])
  const fC = feitasDaSessao(execucoes, sC, ss)
  t('C tem a serie 1 marcada', !!fC['Supino reto_1'], true)
  t('C NAO tem a serie 2 (era do B)', !!fC['Supino reto_2'], false)
}

console.log('\n=== Execucoes antigas, sem sessaoId ===')
{
  const hojeTs = AGORA
  const sPrimeira = sess('p1', 0, 0, 4, hojeTs - 2 * HORA, EM_ANDAMENTO)
  const sSegunda = sess('p2', 1, 0, 4, hojeTs, EM_ANDAMENTO)
  const ss = mapa(sPrimeira, sSegunda)
  const execucoes = {
    velha: { exercicio: 'Agachamento', serie: 1, peso: 100, ts: hojeTs - 3 * HORA },  // sem sessaoId
    nova: { exercicio: 'Agachamento', serie: 2, peso: 100, ts: hojeTs, sessaoId: 'p2' }
  }
  t('orfa entra na PRIMEIRA sessao do dia', Object.keys(execucoesDaSessao(execucoes, sPrimeira, ss)), ['velha'])
  t('orfa NAO aparece na segunda', Object.keys(execucoesDaSessao(execucoes, sSegunda, ss)), ['nova'])

  // Sem sessao nenhuma: comportamento antigo
  const soltas = feitasSoltasDeHoje({
    a: { exercicio: 'Remada', serie: 1, peso: 50, ts: hojeTs },
    b: { exercicio: 'Remada', serie: 2, peso: 50, ts: hojeTs - 30 * DIA },   // outro dia
    c: { exercicio: 'Remada', serie: 3, peso: 50, ts: hojeTs, sessaoId: 'p2' } // ja tem dono
  }, new Date(hojeTs))
  t('soltas: so as de hoje sem dono', Object.keys(soltas), ['Remada_1'])
}

console.log('\n=== Sessao aberta ===')
{
  const ss = mapa(
    sess('f1', 0, 41, 41, AGORA - DIA, CONCLUIDA),
    sess('f2', 1, 3, 40, AGORA, EM_ANDAMENTO)
  )
  t('acha a aberta', aberta(ss)?.id, 'f2')
  t('sem aberta devolve null', aberta(mapa(sess('z', 0, 1, 1, AGORA, CONCLUIDA))), null)
  t('objeto vazio nao quebra', aberta({}), null)
  t('undefined nao quebra', aberta(undefined), null)
  t('lista vem da mais recente', listar(ss).map(s => s.id), ['f2', 'f1'])
}

console.log('\n================================')
console.log(ok + ' passaram, ' + mal + ' falharam')
process.exit(mal ? 1 : 0)
