import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { loadEnvFile } from 'node:process'

// Supply the configured test URL directly, or load a private local env file.
// Nothing from that file, the database URL or random secrets is printed.
if (process.env.SWAYBOUND_TEST_ENV_FILE) loadEnvFile(process.env.SWAYBOUND_TEST_ENV_FILE)
const database = new URL(process.env.TEST_DATABASE_URL ?? '')
if (database.hostname !== '127.0.0.1' || database.pathname !== '/swaybound_test') {
  throw new Error('Only the dedicated loopback swaybound_test database is allowed')
}
const env = {
  ...process.env,
  NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '3000',
  DATABASE_URL: database.href,
  BETTER_AUTH_URL: 'http://127.0.0.1:3000',
  WEB_ORIGIN: 'http://127.0.0.1:5173', MAIL_TRANSPORT: 'capture',
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
}
delete env.WEB_STATIC_DIRECTORY
const [command, ...args] = process.argv.slice(2)
if (!command) throw new Error('A verification command is required')
const child = spawn(command, args, { stdio: 'inherit', env })
child.on('error', error => { console.error(error); process.exitCode = 1 })
child.on('exit', code => { process.exitCode = code ?? 1 })
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => child.kill(signal))
}
