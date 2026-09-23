import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { spawn } from 'node:child_process'

const environment = new URL('../../../.env.local', import.meta.url)
if (existsSync(environment)) loadEnvFile(environment)
const value = process.env.TEST_DATABASE_URL
if (!value) throw new Error('TEST_DATABASE_URL is required; no database tests were run')
let url
try { url = new URL(value) } catch { throw new Error('Invalid TEST_DATABASE_URL') }
if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.hostname !== '127.0.0.1' || url.pathname !== '/swaybound_test') {
  throw new Error('Database tests require the dedicated loopback swaybound_test database')
}
const [command, ...args] = process.argv.slice(2)
if (!command) throw new Error('A database test command is required')
const child = spawn(command, args, { stdio: 'inherit', env: { ...process.env, DATABASE_URL: value } })
child.on('error', () => { process.exitCode = 1 })
child.on('exit', (code) => { process.exitCode = code ?? 1 })
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => child.kill(signal))
