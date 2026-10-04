import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { mailSubjects, renderMail } from '../src/mail/template.ts'

/** Fictional messages only. Does not load configuration, connect to a DB or send mail. */
export async function startMailPreview(port = 8026) {
  let origin
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Referrer-Policy', 'no-referrer')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'")
    if (request.headers.host !== new URL(origin).host || request.method !== 'GET') {
      response.writeHead(403).end('Local preview only')
      return
    }
    const { pathname } = new URL(request.url, origin)
    const artwork = ['/mail/login-arch-v1.png', '/mail/traveller-logo-v1.png']
    if (artwork.includes(pathname)) {
      try {
        const bytes = await readFile(new URL(`../../web/public${pathname}`, import.meta.url))
        response.writeHead(200, { 'Content-Type': 'image/png' }).end(bytes)
      } catch { response.writeHead(404).end('Artwork not found') }
      return
    }
    const samples = {
      '/': { subject: mailSubjects.verification, path: '/api/auth/verify-email?token=preview-only&callbackURL=%2Fworkshop' },
      '/email-change': { subject: mailSubjects.emailChange, path: '/api/auth/confirm-email?token=preview-only' },
      '/password-reset': { subject: mailSubjects.passwordReset, path: '/api/auth/reset-password/preview-only?callbackURL=%2Freset-password' },
    }
    const sample = samples[pathname]
    if (sample) {
      const { html } = renderMail({ subject: sample.subject, url: `${origin}${sample.path}` })
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
      return
    }
    if (pathname.startsWith('/api/auth/')) {
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Preview only. No account was verified or changed. Real authentication is checked separately by the API integration tests.')
      return
    }
    response.writeHead(404).end('Preview not found')
  })
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve) })
  origin = `http://127.0.0.1:${server.address().port}`
  return { server, origin }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { server, origin } = await startMailPreview()
  console.info(`Fictional Wanderfold emails: ${origin}/, ${origin}/email-change, ${origin}/password-reset`)
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
}
