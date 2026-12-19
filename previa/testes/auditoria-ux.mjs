// Auditoria de UI/UX medida (regras da skill ui-ux-pro-max: §1 acessibilidade,
// §2 toque, §5 layout, §6 tipografia). Com a prévia no ar (porta 5199):
//   PLAYWRIGHT=$(npm root -g)/playwright/index.mjs node previa/testes/auditoria-ux.mjs
// Mede em 390px (alvo de toque 44px) e 1440px (24px, WCAG 2.5.8): alvos pequenos,
// controles sem nome acessível, texto abaixo de 12px, ícone decorativo exposto ao
// leitor de tela, quantos h1 cada tela tem e rolagem lateral.
// Peças que crescem a área de toque por ::after (as letras do ciclo) aparecem com o
// tamanho do desenho; a área real foi conferida com elementFromPoint.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright')
const rotas = (process.env.ROTAS || '/aluno?aba=inicio,/aluno?aba=treino,/aluno?aba=evolucao,/aluno?aba=diario,/aluno?aba=suplementos,/aluno?aba=pagamentos,/aluno?aba=chat,/aluno?aba=config,/personal?aba=inicio,/personal?aba=alunos,/personal?aba=financeiro,/personal?aba=chat,/personal?aba=templates,/personal?aba=avaliacoes,/personal?aba=suplementos,/personal?aba=plano,/personal?aba=config,/personal-aluno/ALUNO1,/personal-treino/ALUNO1,/login').split(',')
const larguras = { cel: [390, 844, 44], desk: [1440, 900, 24] }
const b = await chromium.launch()
const resumo = {}
for (const [nome, [w, h, min]] of Object.entries(larguras)) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } })
  await ctx.addInitScript(() => { try { localStorage.setItem('__semTour', '1') } catch {} })
  const p = await ctx.newPage()
  for (const r of rotas) {
    await p.goto('http://localhost:5199' + r); await p.waitForTimeout(700)
    const res = await p.evaluate((min) => {
      const vis = el => { const s = getComputedStyle(el); const rc = el.getBoundingClientRect(); return rc.width > 0 && rc.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
      const desc = el => { const c = (el.className && typeof el.className === 'string') ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : ''; return el.tagName.toLowerCase() + c + ' "' + (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().slice(0, 28).replace(/\s+/g,' ') + '"' }
      const inter = [...document.querySelectorAll('button, a[href], [role=button], input:not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])')].filter(vis)
      const pequenos = [], semNome = [], semCursor = []
      for (const el of inter) {
        const rc = el.getBoundingClientRect()
        // link dentro de texto corrido é exceção do WCAG 2.5.8
        const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline'
        // checkbox/radio escondidos atrás de um rótulo: mede-se o rótulo
        if ((el.type === 'checkbox' || el.type === 'radio') && el.closest('label')) { const l = el.closest('label').getBoundingClientRect(); if (l.height >= min) continue }
        if (!inline && (rc.height < min - 0.5 || rc.width < min - 0.5)) pequenos.push(desc(el) + ' ' + Math.round(rc.width) + 'x' + Math.round(rc.height))
        const nomeAcc = (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.value || el.getAttribute('placeholder') || (el.id && document.querySelector('label[for="' + el.id + '"]')?.innerText) || el.closest('label')?.innerText || el.getAttribute('aria-labelledby') || '').trim()
        if (!nomeAcc) semNome.push(desc(el))
        if ((el.tagName === 'BUTTON' || el.tagName === 'A') && !el.disabled && getComputedStyle(el).cursor !== 'pointer') semCursor.push(desc(el))
      }
      // texto menor que 12px
      const miudos = new Set()
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (tw.nextNode()) { const n = tw.currentNode; if (!n.textContent.trim()) continue; const el = n.parentElement; if (!vis(el)) continue; const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) miudos.add(desc(el) + ' ' + fs + 'px') }
      const svgsSoltos = [...document.querySelectorAll('button svg, a svg')].filter(s => vis(s) && s.getAttribute('aria-hidden') !== 'true' && (s.closest('button,a').innerText.trim() || s.closest('button,a').getAttribute('aria-label'))).length
      const h1 = document.querySelectorAll('h1').length
      return { pequenos, semNome, semCursor, miudos: [...miudos], svgsSoltos, h1, scrollX: document.documentElement.scrollWidth > innerWidth }
    }, min)
    const k = nome + ' ' + r
    resumo[k] = res
  }
  await ctx.close()
}
await b.close()
const agreg = { pequenos: {}, semNome: {}, semCursor: {}, miudos: {} }
let svgs = 0; const semH1 = [], scroll = []
for (const [k, v] of Object.entries(resumo)) {
  for (const c of ['pequenos','semNome','semCursor','miudos']) for (const x of v[c]) { const kk = k.split(' ')[0] + ' ' + x; (agreg[c][kk] ||= new Set()).add(k.split(' ')[1]) }
  svgs += v.svgsSoltos; if (v.h1 !== 1) semH1.push(k + ' h1=' + v.h1); if (v.scrollX) scroll.push(k)
}
for (const c of Object.keys(agreg)) { const e = Object.entries(agreg[c]); console.log('\n### ' + c + ' (' + e.length + ')'); for (const [x, rs] of e.slice(0, 400)) console.log('  ' + x + '  [' + [...rs].map(s=>s.replace(/^\/(aluno|personal)\?aba=/, '$1:')).join(', ') + ']') }
console.log('\n### svg decorativo sem aria-hidden dentro de botao/link com texto:', svgs)
console.log('### paginas sem exatamente 1 h1:', semH1.length); semH1.slice(0, 40).forEach(x => console.log('  ' + x))
console.log('### scroll horizontal:', scroll)
