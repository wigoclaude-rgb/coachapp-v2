/*
  Guarda contra a colisão que já custou uma barra de progresso invisível:
  todo modificador em src/estilos/ precisa começar com `ui-`, senão herda
  estilo do styles.css antigo sem avisar ninguém.
*/
import { readFileSync, readdirSync } from 'fs'
let problemas = 0
for (const arq of readdirSync('src/estilos')) {
  const css = readFileSync('src/estilos/' + arq, 'utf8')
  for (const m of css.matchAll(/\.ui-[a-z0-9-]*\.([a-z][a-z0-9-]*)/g)) {
    if (!m[1].startsWith('ui-')) { console.log(`  ${arq}: modificador solto .${m[1]}`); problemas++ }
  }
}
console.log(problemas ? `\n${problemas} modificador(es) sem prefixo` : 'Nenhum modificador solto.')
process.exit(problemas ? 1 : 0)
