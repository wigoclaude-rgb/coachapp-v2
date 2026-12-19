import { DADOS } from './dados.js'

/*
  Mock reativo do Realtime Database.

  Não é um dublê passivo de propósito: o item 1.3 depende de a escrita aparecer
  na tela ANTES do servidor confirmar, e isso só dá para verificar se o `set`
  realmente mexe nos dados e acorda os `onValue`. Com um stub que não faz nada,
  a tela nunca mudaria e o teste passaria por acidente.
*/

const partes = c => c.split('/').filter(Boolean)
const valorEm = c => partes(c).reduce((o, k) => (o == null ? undefined : o[k]), DADOS)

function gravarEm(caminho, valor) {
  const ps = partes(caminho)
  let alvo = DADOS
  ps.slice(0, -1).forEach(k => { if (alvo[k] == null) alvo[k] = {}; alvo = alvo[k] })
  if (valor === null) delete alvo[ps.at(-1)]
  else alvo[ps.at(-1)] = valor
}

/* Listeners por caminho. Uma escrita acorda o caminho exato e todos os pais —
   gravar em `execucoes/X/abc` precisa acordar quem observa `execucoes/X`. */
const ouvintes = new Map()
function avisar(caminho) {
  const ps = partes(caminho)
  for (let i = ps.length; i >= 0; i--) {
    const pai = ps.slice(0, i).join('/')
    ;(ouvintes.get(pai) || []).forEach(f => f())
  }
}

/* Offline simulado: `window.__offline = true` faz as escritas ficarem na fila,
   como o Firebase faz, e o `.info/connected` virar false. */
const estaOffline = () => typeof window !== 'undefined' && window.__offline === true
const fila = []
function escrever(caminho, valor) {
  if (estaOffline()) {
    // O Firebase aplica localmente mesmo offline — é isso que faz a tela andar.
    gravarEm(caminho, valor); avisar(caminho)
    fila.push({ caminho, valor })
    return new Promise(() => {})   // nunca resolve, como uma escrita enfileirada
  }
  gravarEm(caminho, valor); avisar(caminho)
  return Promise.resolve()
}
if (typeof window !== 'undefined') {
  window.__fila = fila
  window.__dados = DADOS
  window.__voltarSinal = () => { window.__offline = false; fila.length = 0; avisar('') }
}

const snap = c => ({ val: () => valorEm(c) ?? null, exists: () => valorEm(c) != null, key: partes(c).at(-1) })

export const ref = (_db, caminho = '') => ({ caminho, key: partes(caminho).at(-1) })

export const onValue = (r, cb) => {
  const emitir = () => {
    if (r.caminho === '.info/connected') return cb({ val: () => !estaOffline() })
    const lim = (r.mods || []).find(m => m?.tipo === 'limitToLast')
    const bruto = valorEm(r.caminho)
    if (!lim || !bruto) return cb(snap(r.caminho))
    const ultimos = Object.entries(bruto)
      .sort((a, b) => (a[1]?.ts || 0) - (b[1]?.ts || 0)).slice(-lim.n)
    cb({ val: () => Object.fromEntries(ultimos), exists: () => ultimos.length > 0, key: r.key })
  }
  const lista = ouvintes.get(r.caminho) || []
  lista.push(emitir); ouvintes.set(r.caminho, lista)
  setTimeout(emitir, 10)
  return () => ouvintes.set(r.caminho, (ouvintes.get(r.caminho) || []).filter(f => f !== emitir))
}

export const get = async r => snap(r.caminho)
export const set = (r, v) => escrever(r.caminho, v)
export const update = (r, v) => {
  const atual = valorEm(r.caminho) || {}
  // update com chaves em caminho ("id/lidaEm") grava em profundidade, como o real.
  const novo = { ...atual }
  Object.entries(v).forEach(([k, val]) => {
    if (!k.includes('/')) { novo[k] = val; return }
    const ps = k.split('/'); let alvo = novo
    ps.slice(0, -1).forEach(seg => { alvo[seg] = { ...(alvo[seg] || {}) }; alvo = alvo[seg] })
    alvo[ps.at(-1)] = val
  })
  return escrever(r.caminho, novo)
}
export const remove = r => escrever(r.caminho, null)

let seq = 0
export const push = (r, valor) => {
  const chave = '-Prev' + String(seq++).padStart(4, '0')
  const filho = ref(null, r.caminho + '/' + chave)
  if (valor !== undefined) { escrever(filho.caminho, valor); return Promise.resolve(filho) }
  return filho   // sem valor: só gera a chave, como o push real
}

export const serverTimestamp = () => Date.now()
export const runTransaction = async (r, fn) => {
  const novo = fn(valorEm(r.caminho) ?? null)
  await escrever(r.caminho, novo)
  return { snapshot: { val: () => novo } }
}
export const query = (r, ...mods) => ({ ...r, mods })
export const orderByChild = () => ({ tipo: 'orderByChild' })
export const equalTo = () => ({ tipo: 'equalTo' })
export const limitToLast = n => ({ tipo: 'limitToLast', n })
export const onDisconnect = () => ({ set: async () => {}, cancel: async () => {}, update: async () => {} })
export const off = () => {}
export const child = (r, k) => ref(null, r.caminho + '/' + k)
export const getDatabase = () => ({})
