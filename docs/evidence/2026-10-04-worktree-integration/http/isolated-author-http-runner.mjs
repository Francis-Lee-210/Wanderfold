import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
assert.equal(database.hostname, '127.0.0.1')
assert.equal(database.pathname, '/swaybound_test')
const directory = await mkdtemp(join(tmpdir(), 'integration-author-http-'))
const port = 3013
const environment = {
  ...process.env,
  NODE_ENV: 'development', HOST: '127.0.0.1', PORT: String(port),
  DATABASE_URL: database.href, BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  LOCAL_MAIL_DIRECTORY: directory, ADMIN_USER_IDS: '',
}
const { readConfig } = await import(pathToFileURL(join(root, 'apps/api/dist/config.js')))
const { buildApp } = await import(pathToFileURL(join(root, 'apps/api/dist/app.js')))
const { createServices } = await import(pathToFileURL(join(root, 'apps/api/dist/services.js')))
const services = createServices(readConfig(environment))
const app = buildApp({}, services)
try {
  await app.listen({ host: '127.0.0.1', port })
  for (const script of ['http-smoke.mjs', 'playtest-http-smoke.mjs']) {
    console.info(`RUN apps/api/scripts/${script} on isolated loopback ${port}/swaybound_test`)
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [join(root, 'apps/api/scripts', script)], { cwd: root, env: environment, stdio: 'inherit' })
      child.on('error', reject)
      child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${script} exited ${code}`)))
    })
  }
} finally {
  await app.close()
  await rm(directory, { recursive: true, force: true })
}
