/*
  Guarda de regressão da etapa 3. A troca de "qualquer execução conta" por
  "a sessão decide" só é segura se, para quem NÃO tem sessão nenhuma — que é
  todo mundo até esta versão subir — o resultado for exatamente o de antes.
*/
import { diasTreinados } from '../../src/lib/evolucao.js'
import { diasQueContam } from '../../src/lib/sessoes.js'
import { ordenar } from '../../src/lib/evolucao.js'

let ok = 0, mal = 0
const t = (n, a, b) => {
  const i = JSON.stringify(a) === JSON.stringify(b)
  if (i) { ok++; console.log('  ok   ' + n) } else { mal++; console.log(`  FALHA ${n}\n     antigo: ${JSON.stringify(b)}\n     novo:   ${JSON.stringify(a)}`) }
}

const DIA = 86400000
const base = Date.now()
/* Base variada: vários dias, várias séries por dia, dias repetidos, buracos. */
const execucoes = {}
let n = 0
for (const diasAtras of [0, 0, 0, 1, 3, 3, 7, 14, 30, 31, 90]) {
  execucoes['e' + n++] = { exercicio: 'Ex' + (n % 4), serie: (n % 4) + 1, peso: 50 + n, ts: base - diasAtras * DIA }
}

const antigo = [...diasTreinados(ordenar(execucoes))].sort()
const novo = [...diasQueContam(execucoes, {})].sort()
t('mesmos dias sem sessao', novo, antigo)
t('mesma quantidade', novo.length, antigo.length)

const novoUndefined = [...diasQueContam(execucoes, undefined)].sort()
t('sessoes undefined tambem', novoUndefined, antigo)

/* Execução sem ts ou malformada: as duas têm que ignorar igual. */
const sujo = { ...execucoes, lixo: { exercicio: 'X' }, nulo: null }
t('ignora execucao sem ts igual ao antigo',
  [...diasQueContam(sujo, {})].sort(),
  [...diasTreinados(ordenar(sujo))].sort())

t('base vazia', [...diasQueContam({}, {})], [...diasTreinados(ordenar({}))])

console.log('\n================================')
console.log(ok + ' passaram, ' + mal + ' falharam')
process.exit(mal ? 1 : 0)
