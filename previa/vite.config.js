import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const aqui = dirname(fileURLToPath(import.meta.url))
const raiz = resolve(aqui, '..')

/* Troca o firebase real pelos dublês, pelo caminho RESOLVIDO: os componentes
   importam '../firebase' ou '../../firebase' conforme a profundidade, e um
   alias por string erraria metade. */
function dubles() {
  const mapa = {
    'firebase/database': resolve(aqui, 'database.js'),
    'firebase/auth': resolve(aqui, 'auth.js'),
    'firebase/storage': resolve(aqui, 'vazio.js'),
    'firebase/app': resolve(aqui, 'vazio.js')
  }
  return {
    name: 'dubles-firebase', enforce: 'pre',
    async resolveId(fonte, importador) {
      if (mapa[fonte]) return mapa[fonte]
      if (/(^|\/)firebase$/.test(fonte) || fonte.endsWith('/firebase.js')) {
        const r = await this.resolve(fonte, importador, { skipSelf: true })
        if (!r || r.id.startsWith(raiz + '/src/firebase')) return resolve(aqui, 'fb.js')
      }
      return null
    }
  }
}

export default defineConfig({
  root: aqui,
  plugins: [dubles(), react()],
  server: { port: 5199, strictPort: true, fs: { allow: [raiz] } }
})
