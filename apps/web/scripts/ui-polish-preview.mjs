import { createServer as createHttpServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { createServer as createViteServer } from 'vite'
import { installUiBrowserFixture } from './ui-browser-fixture.mjs'
import { readFile } from 'node:fs/promises'

// A disposable preview for visual review. It never connects to a real API.
const webPort = Number(process.env.UI_PREVIEW_PORT ?? 5198)
const apiPort = Number(process.env.UI_PREVIEW_API_PORT ?? 5199)
const origin = `http://127.0.0.1:${webPort}`
const apiOrigin = `http://127.0.0.1:${apiPort}`
let handleRoute
const scene = process.env.UI_PREVIEW_SCENE
const fixtures = scene ? JSON.parse(await readFile(new URL('../../../packages/contracts/fixtures/v2/theme-universal-components.json', import.meta.url), 'utf8')) : null
const document = fixtures?.find(entry => (entry.document.themeId ?? 'paper-theatre') === scene)?.document
if (scene && !document) throw new Error('UI_PREVIEW_SCENE must name one of the nine universal component fixtures')
await installUiBrowserFixture({ route: async (_pattern, handler) => { handleRoute = handler } }, origin, { role: process.env.UI_PREVIEW_ROLE ?? 'author', ...(document ? {document} : {}) })
const api = createHttpServer(async (incoming, response) => {
  try {
    let body = ''
    for await (const chunk of incoming) {
      body += chunk
      if (body.length > 1_000_000) throw new Error('Preview request is too large')
    }
    const request = { method: () => incoming.method, url: () => `${apiOrigin}${incoming.url}`, headers: () => incoming.headers, postDataJSON: () => JSON.parse(body) }
    await handleRoute({ request: () => request, fulfill: async ({ status = 200, contentType, headers = {}, body = '' }) => {
      response.writeHead(status, { ...headers, ...(contentType ? { 'content-type': contentType } : {}) })
      response.end(body)
    } })
  } catch (error) {
    if (!response.headersSent) response.writeHead(500, { 'content-type': 'application/json', 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' })
    response.end(JSON.stringify({ code: 'PREVIEW_ERROR', message: error.message }))
  }
})
const web = await createViteServer({ root: fileURLToPath(new URL('..', import.meta.url)), define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) }, server: { host: '127.0.0.1', port: webPort, strictPort: true } })
await new Promise((resolve, reject) => { api.once('error', reject); api.listen(apiPort, '127.0.0.1', resolve) })
await web.listen()
console.log(`Isolated Wanderfold Workshop preview: ${origin}\nFictional transport data only; no real accounts, API or database.`)
let closing = false
async function close() {
  if (closing) return
  closing = true
  await web.close()
  await new Promise(resolve => api.close(resolve))
}
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void close() })
