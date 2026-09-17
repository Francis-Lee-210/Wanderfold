import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const root = process.cwd()
const { canonicalHash } = await import(pathToFileURL(`${root}/packages/contracts/dist/index.js`))
if (!process.argv[2]) throw new Error('Pass the private fictional browser-QA credential file; never commit that file.')
const fixture = JSON.parse(await readFile(process.argv[2], 'utf8'))
const destination = `${root}/docs/evidence/2026-09-09-community-web`
const base = 'http://127.0.0.1:3000'
async function request(path, cookie, body) {
  const response = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { origin: 'http://127.0.0.1:5173', 'content-type': 'application/json', ...(cookie ? {cookie} : {}) }, ...(body ? {body: JSON.stringify(body)} : {}) })
  assert.equal(response.status, 200, `${path} status`)
  return response.json()
}
async function session(account, run) {
  const response = await fetch(base + '/api/auth/sign-in/email', {method:'POST', headers:{origin:'http://127.0.0.1:5173','content-type':'application/json'}, body:JSON.stringify({email:account.email,password:account.password})})
  assert.equal(response.status, 200, 'Fictional QA sign-in')
  const cookie = response.headers.getSetCookie().map(value=>value.split(';')[0]).join('; ')
  try { return await run(cookie) } finally { await request('/api/auth/sign-out',cookie,{}) }
}
const firstlight = 'beb9d3e0-73e6-4a29-b974-054978d62d3f'
const sway = 'b5bbc469-26e8-4264-b4d1-8696200ada5e'
const expected = [
  [firstlight,1,'1fe3df7a6606daa8cd5f2e61064762c23f8996864b769ded40a47516d631c05f','firstlight-public-v1.json'],
  [firstlight,2,'d9bf3b091911ef8810a6ba76d93d79b645ab04b98c584376f80095a7222e4562','firstlight-public-v2.json'],
  [sway,3,'f25b370edab9a112d5af5b43ead63a0388ef2bdbe7c5450cb9ca0b8d2883b97f','sway-public-v3.json']
]
const result = {verifiedAt:new Date().toISOString(), environment:'normal local API and PostgreSQL; fictional browser QA accounts', publicVersions:[]}
for(const [id,number,hash,file] of expected) {
  const value = await request(`/api/v1/community/publications/${id}/versions/${number}`)
  assert.equal(value.id,id); assert.equal(value.version.number,number)
  assert.equal(value.version.snapshot.contentHash,hash); assert.equal(await canonicalHash(value.document),hash)
  assert.deepEqual(Object.keys(value).sort(),['author','document','id','version'])
  assert.deepEqual(Object.keys(value.author).sort(),['bio','displayName','id'])
  await writeFile(`${destination}/${file}`,JSON.stringify(value.document,null,2)+'\n')
  const {document,...metadata}=value
  result.publicVersions.push(metadata)
}
assert.equal((await request(`/api/v1/community/publications/${firstlight}`)).version.number,2)
const filtered=await request('/api/v1/community/publications?source=tiltX&difficulty=moderate')
assert(filtered.items.some(row=>row.id===sway)); assert(!filtered.items.some(row=>row.id===firstlight))
result.author = await session(fixture.accounts.author,async cookie => {
  const first=await request(`/api/v1/author/publications/${firstlight}/submissions`,cookie)
  const second=await request(`/api/v1/author/publications/${sway}/submissions`,cookie)
  assert.deepEqual(first.items.map(row=>row.status),['approved','approved'])
  assert.deepEqual(second.items.map(row=>row.status),['approved','rejected','withdrawn'])
  assert.equal(first.publication.hiddenAt,null); assert.equal(first.publication.blockedAt,null)
  const events=await request(`/api/v1/publications/${firstlight}/events`,cookie)
  return {firstlight:first,sway:second,firstlightEvents:events}
})
result.readerReports=await session(fixture.accounts.reader, cookie=>request('/api/v1/community/my-reports',cookie))
assert.equal(result.readerReports.items.length,1)
assert.equal(result.readerReports.items[0].versionId,result.publicVersions[0].version.id)
assert.equal(result.readerReports.items[0].status,'action_taken')
assert.equal(result.readerReports.items[0].category,'other')
result.moderation=await session(fixture.accounts.reviewer,async cookie=>({reviews:await request('/api/v1/moderation/submissions',cookie),reports:await request('/api/v1/moderation/reports',cookie),blocked:await request('/api/v1/moderation/blocked-publications',cookie)}))
assert(!result.moderation.blocked.items.some(row=>row.id===firstlight))
assert(!result.moderation.reports.items.some(row=>row.id===result.readerReports.items[0].id))
await writeFile(`${destination}/observed-api-state.json`,JSON.stringify(result,null,2)+'\n')
console.log('Verified 3 immutable public maps, old/current version identity, combined filters, author history, retained reader resolution and cleared moderator block. Temporary verification sessions signed out.')
