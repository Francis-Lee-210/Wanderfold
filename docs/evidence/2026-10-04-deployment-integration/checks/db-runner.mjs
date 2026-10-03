import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'

const database = new URL(process.env.TEST_DATABASE_URL ?? '')
if (database.hostname !== '127.0.0.1' || database.pathname !== '/swaybound_test') {
  throw new Error('Only the dedicated loopback test database is allowed')
}
const env = {
  ...process.env, NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '3000',
  BETTER_AUTH_URL: 'http://127.0.0.1:3000', WEB_ORIGIN: 'http://127.0.0.1:5173',
  BETTER_AUTH_SECRET: randomBytes(48).toString('base64url'),
  PLAYTEST_PIN_HMAC_SECRET: randomBytes(48).toString('base64url'),
  MAIL_TRANSPORT: 'capture',
}
delete env.WEB_STATIC_DIRECTORY
const args = process.argv.slice(2)
if (!args.length) throw new Error('An npm verification command is required')
const result = spawnSync('npm', args, { stdio: 'inherit', env })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
