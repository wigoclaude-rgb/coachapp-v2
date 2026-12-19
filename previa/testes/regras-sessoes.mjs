/*
  Não dá para rodar as regras do Firebase aqui (sem emulador). O que dá, e é o
  que mais quebra na prática, é conferir se os campos que o app GRAVA são
  exatamente os que as regras ACEITAM — com `$outro: .validate false`, um campo
  a mais derruba a escrita inteira em produção, sem erro em desenvolvimento.
*/
import { readFileSync } from 'fs'
import { novaSessao, paraBanco, fechamento } from '../../src/lib/sessoes.js'

const regras = JSON.parse(readFileSync('firebase-regras/database.rules.json', 'utf8')).rules
const no = regras.sessoes?.$alunoUid?.$sessaoId
let ok = 0, mal = 0
const t = (nome, a, b) => {
  const igual = JSON.stringify(a) === JSON.stringify(b)
  if (igual) { ok++; console.log('  ok   ' + nome) }
  else { mal++; console.log(`  FALHA ${nome}\n     esperado: ${JSON.stringify(b)}\n     recebido: ${JSON.stringify(a)}`) }
}

console.log('\n=== Estrutura da regra ===')
t('no sessoes existe', !!no, true)
t('aluno le e escreve', !!regras.sessoes.$alunoUid['.read'] && !!regras.sessoes.$alunoUid['.write'], true)
t('escrita e so do proprio aluno', regras.sessoes.$alunoUid['.write'], 'auth != null && auth.uid === $alunoUid')
t('personal entra na leitura', regras.sessoes.$alunoUid['.read'].includes("personalId"), true)
t('personal NAO entra na escrita', regras.sessoes.$alunoUid['.write'].includes('personalId'), false)
t('campo desconhecido e barrado', no.$outro['.validate'], false)

console.log('\n=== Nenhuma chave de comentario (ja quebrou este projeto antes) ===')
{
  const chaves = []
  const andar = o => Object.entries(o).forEach(([k, v]) => {
    if (!k.startsWith('.') && !k.startsWith('$') && typeof v === 'object' && v) { chaves.push(k); andar(v) }
    else if (typeof v === 'object' && v) andar(v)
  })
  andar(regras)
  const suspeitas = chaves.filter(k => /^[\/_#-]|comentario|coment/i.test(k))
  t('nenhuma chave suspeita de comentario', suspeitas, [])
}

console.log('\n=== O que o app grava cabe no que a regra aceita ===')
{
  const permitidos = Object.keys(no).filter(k => !k.startsWith('.') && k !== '$outro')
  const obrigatorios = JSON.parse(
    no['.validate'].match(/hasChildren\((\[[^\]]*\])\)/)[1].replace(/'/g, '"')
  )

  const nova = paraBanco(novaSessao({ id: 'S1', treinoIdx: 1, treinoNome: 'Treino B', seriesTotal: 40 }))
  const sobrando = Object.keys(nova).filter(k => !permitidos.includes(k))
  t('sessao nova: nenhum campo proibido', sobrando, [])
  const faltando = obrigatorios.filter(k => !(k in nova))
  t('sessao nova: todos os obrigatorios presentes', faltando, [])

  const fech = fechamento({ inicioEm: 1, seriesTotal: 40 }, { seriesFeitas: 40, fimEm: 2, encerradaPor: 'aluno' })
  const sobrandoF = Object.keys(fech).filter(k => !permitidos.includes(k))
  t('fechamento: nenhum campo proibido', sobrandoF, [])

  // Os valores de status e encerradaPor que o app produz tem que casar com a regex
  const reStatus = new RegExp(no.status['.validate'].match(/matches\(\/(.*?)\/\)/)[1])
  t('status "em_andamento" passa', reStatus.test('em_andamento'), true)
  t('status "concluida" passa', reStatus.test('concluida'), true)
  t('status "parcial" passa', reStatus.test('parcial'), true)
  t('status inventado nao passa', reStatus.test('abandonada'), false)

  const reQuem = new RegExp(no.encerradaPor['.validate'].match(/matches\(\/(.*?)\/\)/)[1])
  t('encerradaPor "aluno" passa', reQuem.test('aluno'), true)
  t('encerradaPor "automatico" passa', reQuem.test('automatico'), true)
  t('encerradaPor inventado nao passa', reQuem.test('sistema'), false)

  // `dia` precisa casar com a regex de data
  const reDia = new RegExp(no.dia['.validate'].match(/matches\(\/(.*?)\/\)/)[1])
  t('dia gerado casa com a regex', reDia.test(nova.dia), true)
}

console.log('\n=== fimEm compara com o inicio do proprio dado novo ===')
t('usa newData.parent(), nao data.parent()',
  no.fimEm['.validate'].includes('newData.parent()'), true)

console.log('\n================================')
console.log(ok + ' passaram, ' + mal + ' falharam')
process.exit(mal ? 1 : 0)
