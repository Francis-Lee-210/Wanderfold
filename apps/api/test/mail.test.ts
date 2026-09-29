import { mkdir, mkdtemp, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { MailCapture } from '../src/mail/capture.js'

it('captures local messages durably, rejects outside links and reports write failures', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'swaybound-mail-test-'))
  try {
    const mail = new MailCapture(directory, ['http://127.0.0.1:3000'])
    mail.enqueue({ to: 'fictional@swaybound.test', subject: 'Verify', url: 'http://127.0.0.1:3000/api/auth/verify-email?token=synthetic' })
    await mail.flush()
    const saved = await new MailCapture(directory, ['http://127.0.0.1:3000']).list()
    expect(saved).toHaveLength(1)
    if (process.platform !== 'win32') expect((await stat(join(directory, `${saved[0].id}.json`))).mode & 0o777).toBe(0o600)
    mail.enqueue({ to: 'fictional@swaybound.test', subject: 'Bad link', url: 'https://example.com/' })
    await expect(mail.flush()).rejects.toThrow('Local email capture failed')
    expect(await mail.list()).toHaveLength(1)
    const retryCheckpoint = mail.checkpoint()
    mail.enqueue({ to: 'fictional@swaybound.test', subject: 'Retry', url: 'http://127.0.0.1:3000/api/auth/verify-email?token=retry' })
    await expect(mail.flushSince(retryCheckpoint)).resolves.toBeUndefined()
    expect(mail.healthy).toBe(false)
    const blocked = join(directory, 'regular-file')
    await writeFile(blocked, '')
    const unavailable = new MailCapture(blocked, ['http://127.0.0.1:3000'])
    unavailable.enqueue({ to: 'fictional@swaybound.test', subject: 'Verify', url: 'http://127.0.0.1:3000/' })
    await expect(unavailable.flush()).rejects.toThrow('Local email capture failed')
    expect(unavailable.healthy).toBe(false)
    const retry = unavailable.checkpoint()
    await unlink(blocked)
    await mkdir(blocked)
    unavailable.enqueue({ to: 'fictional@swaybound.test', subject: 'Recovered', url: 'http://127.0.0.1:3000/' })
    await expect(unavailable.flushSince(retry)).resolves.toBeUndefined()
    expect(unavailable.healthy).toBe(false)

    const concurrent = new MailCapture(directory, ['http://127.0.0.1:3000'])
    const [failedRequest, successfulRequest] = await Promise.all([
      concurrent.withRequest(async () => { concurrent.enqueue({ to: 'fictional@swaybound.test', subject: 'Bad request', url: 'https://example.com/' }) }),
      concurrent.withRequest(async () => { concurrent.enqueue({ to: 'fictional@swaybound.test', subject: 'Good request', url: 'http://127.0.0.1:3000/' }) }),
    ])
    await expect(failedRequest.flush()).rejects.toThrow('Local email capture failed')
    await expect(successfulRequest.flush()).resolves.toBeUndefined()
  } finally { await rm(directory, { recursive: true, force: true }) }
})
