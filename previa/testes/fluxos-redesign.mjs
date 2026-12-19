/*
  Fluxos do redesign 2027, na prévia (Firebase simulado em memória).
  Rodar com a prévia no ar:  npx vite --config previa/vite.config.js
  e depois:                 node previa/testes/fluxos-redesign.mjs

  Confere, nas três larguras: toda aba abre sem erro e sem rolagem lateral; a
  navegação (lateral, trilho, barra inferior e "Mais") troca de aba; o voltar do
  navegador volta de aba; o link da notificação abre a dose; e as ações que gravam
  dados gravam no mesmo formato de antes.
*/
const PW = process.env.PLAYWRIGHT || 'playwright'
const { chromium } = await import(PW)
const BASE = 'http://localhost:5199'
const LARG = { desktop: [1440, 900], tablet: [820, 1100], celular: [390, 844] }
const ABAS_ALUNO = ['inicio', 'treino', 'evolucao', 'diario', 'suplementos', 'pagamentos', 'chat', 'config']
const ABAS_PERSONAL = ['inicio', 'alunos', 'chat', 'financeiro', 'templates', 'avaliacoes', 'meutreino', 'suplementos', 'plano', 'config']

let falhas = 0, ok = 0
const conferir = (cond, msg) => { if (cond) ok++; else { falhas++; console.log('  FALHOU:', msg) } }

const b = await chromium.launch()
async function pagina(w, h) {
  const p = await b.newPage({ viewport: { width: w, height: h } })
  p.erros = []
  p.on('pageerror', e => p.erros.push(e.message))
  p.on('console', m => { if (m.type() === 'error') p.erros.push(m.text().slice(0, 160)) })
  return p
}
const larguraExcede = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

for (const [nome, [w, h]] of Object.entries(LARG)) {
  console.log(`\n== ${nome} (${w}px)`)
  for (const [papel, abas] of [['aluno', ABAS_ALUNO], ['personal', ABAS_PERSONAL]]) {
    const p = await pagina(w, h)
    for (const aba of abas) {
      p.erros.length = 0
      await p.goto(`${BASE}/${papel}?aba=${aba}`); await p.waitForTimeout(500)
      const sobra = await larguraExcede(p)
      conferir(p.erros.length === 0, `${papel}/${aba}: erros ${JSON.stringify(p.erros)}`)
      conferir(sobra <= 1, `${papel}/${aba}: rolagem lateral de ${sobra}px`)
      const ativo = await p.locator('[aria-current="page"]:visible').count()
      const noMais = nome === 'celular' && !['inicio', 'treino', 'evolucao', 'chat', 'alunos', 'financeiro'].includes(aba)
      conferir(ativo >= 1 || noMais, `${papel}/${aba}: nenhum item de navegação marcado como atual`)
    }
    await p.close()
  }
}

console.log('\n== navegação e histórico (celular)')
{
  const p = await pagina(390, 844)
  await p.goto(`${BASE}/aluno`); await p.waitForTimeout(500)
  await p.locator('.barra-inferior').getByRole('button', { name: 'Treino' }).click()
  conferir(p.url().includes('aba=treino'), 'barra inferior leva ao Treino')
  await p.locator('.barra-inferior').getByRole('button', { name: 'Mais' }).click()
  const folha = p.getByRole('dialog', { name: 'Mais opções' })
  conferir(await folha.isVisible(), 'folha Mais abre')
  await folha.getByRole('button', { name: 'Pagamentos' }).click()
  conferir(p.url().includes('aba=pagamentos') && !(await folha.count()), 'folha Mais leva a Pagamentos e fecha')
  await p.goBack(); await p.waitForTimeout(300)
  conferir(p.url().includes('aba=treino'), 'voltar do navegador volta para Treino')
  await p.locator('.barra-inferior').getByRole('button', { name: 'Mais' }).click()
  await p.keyboard.press('Escape')
  conferir(!(await p.getByRole('dialog', { name: 'Mais opções' }).count()), 'Esc fecha a folha Mais')
  await p.goto(`${BASE}/aluno?aba=suplementos&sup=s1`); await p.waitForTimeout(600)
  conferir(await p.locator('.topbar-titulo h1').textContent() === 'Suplementação', 'link da notificação abre Suplementação')
  conferir(p.erros.length === 0, 'navegação sem erros: ' + JSON.stringify(p.erros))
  await p.close()
}

console.log('\n== personal: atenção, atividade, ficha e voltar (desktop)')
{
  const p = await pagina(1440, 900)
  await p.goto(`${BASE}/personal?aba=inicio`); await p.waitForTimeout(600)
  await p.locator('.atividade-item', { hasText: 'em atraso' }).getByRole('button', { name: 'Ver' }).click()
  await p.waitForTimeout(300)
  conferir(p.url().includes('aba=alunos'), '"Ver" de em atraso leva a Alunos')
  conferir(await p.locator('.filtro-chip.ativo', { hasText: 'Em atraso' }).count() === 1, '"Ver" aplica o filtro Em atraso')
  await p.goto(`${BASE}/personal?aba=inicio`); await p.waitForTimeout(600)
  await p.locator('a.at-link').first().click(); await p.waitForTimeout(500)
  conferir(/personal-aluno\//.test(p.url()), 'atividade recente abre a ficha do aluno')
  await p.getByRole('button', { name: 'Alunos' }).first().click(); await p.waitForTimeout(400)
  conferir(p.url().endsWith('/personal?aba=inicio'), 'voltar da ficha retorna ao Início, de onde veio: ' + p.url())
  conferir(p.erros.length === 0, 'sem erros: ' + JSON.stringify(p.erros))
  await p.close()
}

console.log('\n== gravações')
{
  const p = await pagina(390, 844)
  await p.goto(`${BASE}/aluno?aba=treino`); await p.waitForTimeout(700)
  const n0 = await p.evaluate(() => Object.keys(window.__dados.execucoes.ALUNO1).length)
  await p.locator('.tr-ex.aberto button[aria-label^="Marcar a 1ª"]').click(); await p.waitForTimeout(300)
  const ex = await p.evaluate(() => Object.values(window.__dados.execucoes.ALUNO1).sort((a, b) => b.ts - a.ts)[0])
  conferir(await p.evaluate(() => Object.keys(window.__dados.execucoes.ALUNO1).length) === n0 + 1, 'marcar série grava uma execução')
  conferir(ex.exercicio && ex.serie === 1 && ex.sessaoId && 'treinoIdx' in ex, 'execução no formato de sempre: ' + JSON.stringify(ex))
  p.erros.length = 0
  await p.goto(`${BASE}/aluno?aba=treino`); await p.waitForTimeout(700)
  await p.getByRole('button', { name: /Começar treino/ }).first().click(); await p.waitForTimeout(600)
  conferir(p.erros.length === 0, '"Começar treino" sem erro: ' + JSON.stringify(p.erros))
  conferir(await p.evaluate(() => Object.values(window.__dados.sessoes.ALUNO1).some(s => s.status === 'em_andamento')), '"Começar treino" abre a sessão')
  conferir(await p.locator('.tr-ex.aberto').evaluate(el => el.getBoundingClientRect().top < window.innerHeight / 2), '"Começar treino" leva ao primeiro exercício')
  await p.close()

  const q = await pagina(1440, 900)
  await q.goto(`${BASE}/personal?aba=financeiro`); await q.waitForTimeout(700)
  await q.getByRole('button', { name: 'Confirmar pagamento' }).first().click(); await q.waitForTimeout(400)
  const c0 = await q.evaluate(() => window.__dados.cobrancas.ALUNO2.C0)
  conferir(c0.status === 'pago' && c0.validadaPor === 'PERS1', 'confirmar pagamento grava pago e quem validou: ' + JSON.stringify(c0))
  conferir(q.erros.length === 0, 'sem erros: ' + JSON.stringify(q.erros))
  await q.close()
}

await b.close()
console.log(`\n${ok} conferências ok, ${falhas} falha(s)`)
process.exit(falhas ? 1 : 0)
