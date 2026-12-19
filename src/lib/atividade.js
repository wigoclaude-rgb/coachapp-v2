/*
  Atividade recente do personal, agrupada por TREINO e não por série.

  A lista antiga mostrava as 12 últimas séries soltas: um único treino de um
  aluno enchia a tela inteira ("Willyam · remada · série 2", "Willyam · remada ·
  série 1"...) e o personal não via quem mais tinha treinado. O que ele quer
  saber é "quem treinou, o quê, e até onde foi".

  Agrupa pela sessão (`sessaoId`) quando existe; execução antiga, sem sessão,
  agrupa por aluno + dia — o mesmo critério de histórico que `sessoes.js` usa
  para não apagar o passado de quem treinava antes das sessões existirem.
*/

const diaDe = ts => {
  const d = new Date(ts)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/**
 * @param execucoes  { [alunoUid]: { [id]: { exercicio, ts, sessaoId? } } }
 * @param alunos     { [alunoUid]: { nome } } — só quem está na carteira entra
 * @param sessoes    { [alunoUid]: { [sessaoId]: { treinoNome, seriesTotal, status } } }
 * @returns [{ chave, uid, aluno, treino, series, total, status, inicio, fim, exercicios }]
 */
export function atividadeRecente(execucoes, alunos, sessoes, limite = 8) {
  const grupos = new Map()
  Object.entries(execucoes || {}).forEach(([uid, exs]) => {
    if (!alunos?.[uid]) return
    Object.values(exs || {}).forEach(e => {
      if (!e || !e.ts) return
      const chave = uid + '/' + (e.sessaoId || 'dia-' + diaDe(e.ts))
      let g = grupos.get(chave)
      if (!g) {
        const s = e.sessaoId ? sessoes?.[uid]?.[e.sessaoId] : null
        g = {
          chave, uid, aluno: alunos[uid].nome || 'Aluno',
          treino: s?.treinoNome || '', total: Number(s?.seriesTotal) || 0, status: s?.status || null,
          series: 0, inicio: e.ts, fim: e.ts, exercicios: new Set()
        }
        grupos.set(chave, g)
      }
      g.series++
      g.inicio = Math.min(g.inicio, e.ts)
      g.fim = Math.max(g.fim, e.ts)
      if (e.exercicio) g.exercicios.add(e.exercicio)
    })
  })
  return [...grupos.values()]
    .sort((a, b) => b.fim - a.fim)
    .slice(0, limite)
    .map(g => ({ ...g, exercicios: [...g.exercicios] }))
}

/** "hoje 19:20", "ontem 07:05", "14/12 18:30" — relativo só onde ajuda. */
export function quandoCurto(ts, agora = Date.now()) {
  const hora = new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const dia = diaDe(ts)
  if (dia === diaDe(agora)) return 'hoje ' + hora
  if (dia === diaDe(agora - 86400000)) return 'ontem ' + hora
  const d = new Date(ts)
  return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + hora
}
