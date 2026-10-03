import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const runtime = command === 'build' ? readFileSync(new URL('./public/desktop-playtest/runtime.js', import.meta.url)) : null
  const fileName = runtime ? `assets/desktop-runtime-${createHash('sha256').update(runtime).digest('hex').slice(0, 16)}.js` : 'desktop-playtest/runtime.js'
  return {
    define: { __DESKTOP_RUNTIME_URL__: JSON.stringify(`/${fileName}`) },
    plugins: [react(), {
      name: 'shared-dart-runtime',
      generateBundle() { if (runtime) this.emitFile({ type: 'asset', fileName, source: runtime }) },
    }],
  }
})
