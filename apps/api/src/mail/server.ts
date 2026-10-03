import Fastify from 'fastify'
import { loadLocalEnvironment, readConfig } from '../config.js'
import { MailCapture } from './capture.js'

loadLocalEnvironment()
const config = readConfig()
if (config.production) throw new Error('The local inbox is disabled in production')
const mailbox = new MailCapture(config.mailDirectory, [config.authUrl, config.webOrigin])
const app = Fastify({ logger: false })
const port = Number(process.env.LOCAL_MAIL_VIEWER_PORT ?? 8025)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid LOCAL_MAIL_VIEWER_PORT')
const authority = `127.0.0.1:${port}`
const origin = `http://${authority}`
const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

app.addHook('onRequest', async (request, reply) => {
  if (request.headers.host !== authority || (request.headers.origin && request.headers.origin !== origin)) {
    return reply.code(403).send('Local mailbox only')
  }
  reply.headers({ 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" })
})

app.get('/', async (_request, reply) => {
  const messages = await mailbox.list()
  return reply.type('text/html; charset=utf-8').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Swaybound local mail</title><style>body{max-width:760px;margin:48px auto;padding:0 20px;background:#f0e6d2;color:#223c42;font:16px/1.5 system-ui}article{border-top:1px solid #9ca9a1;padding:20px 0}small{display:block}a{color:#235949}h1{font-family:Georgia,serif}</style><h1>Local mail</h1><p>Swaybound development inbox. Refresh to see new messages. No email leaves this computer.</p>${messages.length ? messages.map((mail) => `<article><h2>${escape(mail.subject)}</h2><small>To ${escape(mail.to)} · ${escape(mail.createdAt)}</small><a href="${escape(mail.url)}">Open local verification or recovery link</a></article>`).join('') : '<p>No messages yet.</p>'}</html>`)
})

await app.listen({ host: '127.0.0.1', port })
console.info(`Local mail capture viewer: ${origin}`)
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close() })
