import { buildApp } from './app.js'
import { loadLocalEnvironment, readConfig } from './config.js'
import { createServices } from './services.js'
import { requestLog } from './http/logging.js'

loadLocalEnvironment()
const config = readConfig()
const app = buildApp({ logger: {
  serializers: { req: requestLog },
  redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers.set-cookie'],
} }, createServices(config))

try {
  await app.listen({ host: config.host, port: config.port })
} catch {
  app.log.error('API startup failed; check configuration, Web build and migrations')
  await app.close()
  process.exit(1)
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close() })
