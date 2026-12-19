import {
  repsAlvo, repsParaGravar, abaixoDoAlvo,
  rodadasDoBloco, rodadaCompleta, rodadaDaVez
} from '../../src/lib/series.js'

let ok = 0, mal = 0
const t = (n, a, b) => {
  const i = JSON.stringify(a) === JSON.stringify(b)
  if (i) { ok++; console.log('  ok   ' + n) }
  else { mal++; console.log(`  FALHA ${n}\n     esperado: ${JSON.stringify(b)}\n     recebido: ${JSON.stringify(a)}`) }
}
const chave = (nome, serie) => nome + '_' + serie

console.log('\n=== Ler o que o personal escreveu ===')
{
  t('intervalo 6-8', repsAlvo('6-8'), { min: 6, max: 8, sugerido: 8, legivel: '6-8' })
  t('sugerido e o ALTO do intervalo', repsAlvo('10-12').sugerido, 12)
  t('intervalo invertido se ajeita', repsAlvo('12-10'), { min: 10, max: 12, sugerido: 12, legivel: '12-10' })
  t('com "a" no meio', repsAlvo('8 a 10'), { min: 8, max: 10, sugerido: 10, legivel: '8 a 10' })
  t('com "ate"', repsAlvo('8 até 10').min, 8)
  t('traco longo', repsAlvo('6–8').max, 8)
  t('numero solto', repsAlvo('12'), { min: 12, max: 12, sugerido: 12, legivel: '12' })
  t('numero com sufixo', repsAlvo('12 reps').sugerido, 12)
  t('espacos em volta', repsAlvo('  15  ').sugerido, 15)
}

console.log('\n=== Texto que nao e alvo: nao inventa numero ===')
{
  t('ate a falha', repsAlvo('até a falha'), null)
  t('maximo', repsAlvo('máximo'), null)
  t('vazio', repsAlvo(''), null)
  t('so espaco', repsAlvo('   '), null)
  t('undefined', repsAlvo(undefined), null)
  t('null', repsAlvo(null), null)
  // Tem numero mas nao e prescricao de repeticao
  t('texto com numero no meio nao vira alvo', repsAlvo('faça 3 series de 12 com calma'), null)
  t('isometria em segundos nao vira alvo', repsAlvo('30s'), null)
}

console.log('\n=== Campo vazio = fez o que foi pedido ===')
{
  t('nao digitou: grava o alvo', repsParaGravar('', '6-8'), 8)
  t('undefined: grava o alvo', repsParaGravar(undefined, '12'), 12)
  t('digitou menos: grava o que digitou', repsParaGravar('6', '6-8'), 6)
  t('digitou mais: grava o que digitou', repsParaGravar('10', '6-8'), 10)
  t('digitou numero como number', repsParaGravar(7, '6-8'), 7)
  t('sem alvo legivel e sem digitar: nada', repsParaGravar('', 'até a falha'), null)
  t('sem alvo mas digitou: grava', repsParaGravar('14', 'até a falha'), 14)
  t('zero nao e repeticao', repsParaGravar('0', '6-8'), null)
  t('texto invalido nao vira numero', repsParaGravar('abc', '6-8'), null)
}

console.log('\n=== Abaixo do combinado: compara com o MINIMO ===')
{
  t('6 num 6-8 cumpre', abaixoDoAlvo(6, '6-8'), false)
  t('5 num 6-8 fica abaixo', abaixoDoAlvo(5, '6-8'), true)
  t('8 num 6-8 cumpre', abaixoDoAlvo(8, '6-8'), false)
  t('10 num 6-8 passou, nao e abaixo', abaixoDoAlvo(10, '6-8'), false)
  t('11 num alvo exato de 12 fica abaixo', abaixoDoAlvo(11, '12'), true)
  t('12 num 12 cumpre', abaixoDoAlvo(12, '12'), false)
  t('sem alvo legivel nunca acusa', abaixoDoAlvo(3, 'até a falha'), false)
  t('sem numero feito nunca acusa', abaixoDoAlvo(null, '6-8'), false)
  t('zero nunca acusa', abaixoDoAlvo(0, '6-8'), false)
}

console.log('\n=== Rodadas do bi-set ===')
{
  const ex = (nome, series, descanso = 60) => ({
    nome, linhas: Array.from({ length: series }, (_, i) => ({ reps: '10', carga: String(50 + i), descanso }))
  })

  // Exercicio solto: uma rodada por serie, um item cada
  const solto = rodadasDoBloco({ exercicios: [ex('Supino', 3)] })
  t('solto: 3 rodadas', solto.length, 3)
  t('solto: 1 item por rodada', solto[0].itens.length, 1)

  // Bi-set equilibrado
  const par = rodadasDoBloco({ exercicios: [ex('Cross over', 4), ex('Flexão', 4)] })
  t('bi-set: 4 rodadas', par.length, 4)
  t('bi-set: 2 itens por rodada', par[0].itens.map(i => i.exercicio.nome), ['Cross over', 'Flexão'])
  t('a serie acompanha a rodada', par[2].itens.map(i => i.serie), [3, 3])

  // Series diferentes: a rodada que sobra fica so com quem tem
  const desigual = rodadasDoBloco({ exercicios: [ex('Cross over', 4), ex('Flexão', 3)] })
  t('desigual: 4 rodadas (o maior)', desigual.length, 4)
  t('rodada 3: os dois tem linha', desigual[2].itens.map(i => !!i.linha), [true, true])
  t('rodada 4: so quem tem serie', desigual[3].itens.map(i => !!i.linha), [true, false])
  t('quem terminou vira traco (linha null)', desigual[3].itens[1].linha, null)

  // Descanso da rodada
  const tempos = rodadasDoBloco({ exercicios: [ex('A', 2, 60), ex('B', 2, 90)] })
  t('descanso da rodada e o maior do bloco', tempos[0].descanso, 90)

  t('bloco vazio nao quebra', rodadasDoBloco({ exercicios: [] }), [])
  t('bloco undefined nao quebra', rodadasDoBloco(undefined), [])
}

console.log('\n=== Rodada completa e rodada da vez ===')
{
  const ex = (nome, series) => ({ nome, linhas: Array.from({ length: series }, () => ({ reps: '10', carga: '50', descanso: 60 })) })
  const bloco = { exercicios: [ex('Cross over', 4), ex('Flexão', 3)] }
  const rodadas = rodadasDoBloco(bloco)

  t('nada feito: rodada 1 e a da vez', rodadaDaVez(rodadas, {}, chave).numero, 1)

  // Marcou so um dos dois: a rodada NAO esta completa
  const meio = { [chave('Cross over', 1)]: {} }
  t('so um marcado: rodada incompleta', rodadaCompleta(rodadas[0], meio, chave), false)
  t('e continua sendo a da vez', rodadaDaVez(rodadas, meio, chave).numero, 1)

  // Marcou os dois
  const inteira = { ...meio, [chave('Flexão', 1)]: {} }
  t('os dois marcados: rodada completa', rodadaCompleta(rodadas[0], inteira, chave), true)
  t('passa para a rodada 2', rodadaDaVez(rodadas, inteira, chave).numero, 2)

  // A rodada 4 so tem o Cross over: marcar ele basta
  const quase = {}
  for (let s = 1; s <= 3; s++) { quase[chave('Cross over', s)] = {}; quase[chave('Flexão', s)] = {} }
  t('rodada 4 e a da vez', rodadaDaVez(rodadas, quase, chave).numero, 4)
  const fim = { ...quase, [chave('Cross over', 4)]: {} }
  t('rodada 4 completa so com quem tem serie', rodadaCompleta(rodadas[3], fim, chave), true)
  t('bloco inteiro concluido', rodadaDaVez(rodadas, fim, chave), null)
}

console.log('\n================================')
console.log(ok + ' passaram, ' + mal + ' falharam')
process.exit(mal ? 1 : 0)
