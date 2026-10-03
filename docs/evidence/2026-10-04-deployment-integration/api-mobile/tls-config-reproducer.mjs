import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const root = process.cwd()
const require = createRequire(join(root, 'package.json'))
const { parse } = require('pg-connection-string')
const { readConfig } = await import(pathToFileURL(join(root, 'apps/api/src/config.ts')).href)
const base = {NODE_ENV:'production',PORT:'10000',DATABASE_URL:'postgresql://fixture:fixture@db.example.test/db?sslmode=require',BETTER_AUTH_URL:'https://workshop.example.test',WEB_ORIGIN:'https://workshop.example.test',BETTER_AUTH_SECRET:'a'.repeat(48),PLAYTEST_PIN_HMAC_SECRET:'b'.repeat(48),MAIL_TRANSPORT:'resend',RESEND_API_KEY:'re_fictional',MAIL_FROM:'accounts@example.test',MAIL_ENCRYPTION_KEY:Buffer.alloc(32,3).toString('base64url')}
const results = []
for (const query of ['sslmode=verify-full','sslmode=require&sslmode=disable','sslmode=verify-full&sslmode=no-verify','sslmode=require&sslmode=require']) {
 const databaseUrl = 'postgresql://fixture:fixture@db.example.test/db?' + query
 let accepted = true
 try { readConfig({...base,DATABASE_URL:databaseUrl}) } catch { accepted = false }
 results.push({query,configAccepted:accepted,driverTls:parse(databaseUrl).ssl})
}
let localhostAccepted = true
try { readConfig({...base,BETTER_AUTH_URL:'https://app.localhost',WEB_ORIGIN:'https://app.localhost'}) } catch { localhostAccepted = false }
console.log(JSON.stringify({network:'none; in-memory configuration and installed driver parser only',results,localhostAccepted},null,2))
