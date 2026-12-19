import {
  resumir, montar, filtrar, totalNaoLidas, contarPorFiltro, LIMITE_MENSAGENS
} from '../../src/lib/conversas.js'

let ok = 0, mal = 0
const t = (nome, a, b) => {
  const igual = JSON.stringify(a) === JSON.stringify(b)
  if (igual) { ok++; console.log('  ok   ' + nome) }
  else { mal++; console.log(`  FALHA ${nome}\n     esperado: ${JSON.stringify(b)}\n     recebido: ${JSON.stringify(a)}`) }
}
const EU = 'PERS1', ELE = 'ALUNO1'
const msg = (de, texto, ts, lidaEm) => ({ de, texto, ts, ...(lidaEm ? { lidaEm } : {}) })

console.log('\n=== Resumo de uma conversa ===')
{
  const vazia = resumir({}, EU)
  t('conversa vazia tem formato igual', vazia.vazia, true)
  t('conversa vazia nao tem nao lidas', vazia.naoLidas, 0)
  t('undefined nao quebra', resumir(undefined, EU).vazia, true)

  const c = resumir({
    a: msg(ELE, 'oi', 100),
    b: msg(EU, 'opa', 200, 250),
    c: msg(ELE, 'o supino ta pegando no ombro', 300)
  }, EU)
  t('pega a ultima pelo ts', c.ultima, 'o supino ta pegando no ombro')
  t('ts da ultima', c.ts, 300)
  t('ultima nao e minha', c.deMim, false)
  t('conta as nao lidas dele', c.naoLidas, 2)
  t('sem resposta quando ele falou por ultimo', c.semResposta, true)

  const d = resumir({ a: msg(ELE, 'oi', 100, 150), b: msg(EU, 'fala', 200) }, EU)
  t('minha mensagem nunca conta como nao lida', d.naoLidas, 0)
  t('respondi: nao fica sem resposta', d.semResposta, false)
  t('ultima minha', d.deMim, true)

  // Recibo e resposta sao coisas diferentes
  const e = resumir({ a: msg(ELE, 'oi', 100, 150) }, EU)
  t('li mas nao respondi: 0 nao lidas e sem resposta', [e.naoLidas, e.semResposta], [0, true])
}

console.log('\n=== Previa ===')
{
  const r = resumir({ a: msg(ELE, '  quebra\nde   linha  ', 10) }, EU)
  t('quebra de linha vira espaco', r.ultima, 'quebra de linha')
  const longo = 'x'.repeat(200)
  const l = resumir({ a: msg(ELE, longo, 10) }, EU)
  t('texto longo e cortado', l.ultima.length, 80)
  t('corte termina em reticencias', l.ultima.endsWith('…'), true)
  t('texto ausente nao quebra', resumir({ a: { de: ELE, ts: 10 } }, EU).ultima, '')
  t('mensagem sem ts e ignorada', resumir({ a: { de: ELE, texto: 'x' } }, EU).vazia, true)
}

console.log('\n=== Saturacao do limite de ' + LIMITE_MENSAGENS + ' ===')
{
  const muitas = {}
  for (let i = 0; i < LIMITE_MENSAGENS; i++) muitas['m' + i] = msg(ELE, 'oi ' + i, 1000 + i)
  const r = resumir(muitas, EU)
  t('30 nao lidas satura', [r.naoLidas, r.saturado], [30, true])
  const quase = {}
  for (let i = 0; i < LIMITE_MENSAGENS - 1; i++) quase['m' + i] = msg(ELE, 'oi', 1000 + i)
  t('29 nao satura', resumir(quase, EU).saturado, false)
}

console.log('\n=== Ordenacao ===')
{
  const fichas = [
    { uid: 'A', nome: 'Ana' }, { uid: 'B', nome: 'Bruno' },
    { uid: 'C', nome: 'Carla' }, { uid: 'D', nome: 'Daniel' }
  ]
  const porAluno = {
    A: { x: msg('A', 'antiga', 100) },
    B: { x: msg('B', 'recente', 900) },
    C: {},                                  // nunca conversou
    D: { x: msg(EU, 'media', 500) }
  }
  const lista = montar(fichas, porAluno, EU)
  t('mais recente primeiro', lista.map(c => c.uid), ['B', 'D', 'A', 'C'])
  t('quem nunca conversou vai pro fim', lista[3].uid, 'C')
  t('ficha sem conversa continua na lista', lista.length, 4)
  t('preserva os dados da ficha', lista[0].nome, 'Bruno')

  const doisVazios = montar(
    [{ uid: 'Z', nome: 'Zeca' }, { uid: 'A', nome: 'Alice' }], {}, EU)
  t('vazios em ordem alfabetica', doisVazios.map(c => c.nome), ['Alice', 'Zeca'])
  t('lista vazia nao quebra', montar([], {}, EU), [])
  t('fichas undefined nao quebra', montar(undefined, undefined, EU), [])
}

console.log('\n=== Filtros e contadores ===')
{
  const lista = montar(
    [{ uid: 'A', nome: 'Ana' }, { uid: 'B', nome: 'Bruno' }, { uid: 'C', nome: 'Carla' }],
    {
      A: { x: msg('A', 'nao li', 300) },                       // nao lida + sem resposta
      B: { x: msg('B', 'li', 200, 250) },                      // lida, mas sem resposta
      C: { x: msg(EU, 'respondi', 100) }                       // respondida
    }, EU)

  t('filtro todas', filtrar(lista, 'todas').length, 3)
  t('filtro nao lidas', filtrar(lista, 'nao_lidas').map(c => c.uid), ['A'])
  t('filtro sem resposta inclui a ja lida', filtrar(lista, 'sem_resposta').map(c => c.uid), ['A', 'B'])
  t('filtro desconhecido devolve tudo', filtrar(lista, 'xx').length, 3)
  t('contagem por filtro', contarPorFiltro(lista), { todas: 3, nao_lidas: 1, sem_resposta: 2 })
  t('total do badge', totalNaoLidas(lista), { total: 1, saturado: false })
  t('badge de lista vazia', totalNaoLidas([]), { total: 0, saturado: false })
}

console.log('\n================================')
console.log(ok + ' passaram, ' + mal + ' falharam')
process.exit(mal ? 1 : 0)
