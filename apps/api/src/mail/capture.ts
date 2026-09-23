import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export interface CapturedMail {
  id: string
  createdAt: string
  to: string
  subject: string
  url: string
}

/** Local delivery adapter. Nothing in this module opens an external connection. */
export class MailCapture {
  private pending = new Set<Promise<void>>()
  private failed = false

  readonly directory: string
  private origins: readonly string[]
  constructor(directory: string, origins: readonly string[]) {
    this.directory = directory
    this.origins = origins
  }

  enqueue(message: Pick<CapturedMail, 'to' | 'subject' | 'url'>): void {
    const operation = this.write(message).catch(() => { this.failed = true })
    this.pending.add(operation)
    void operation.finally(() => this.pending.delete(operation))
  }

  async flush(): Promise<void> {
    await Promise.all(this.pending)
    if (this.failed) throw new Error('Local email capture failed')
  }

  get healthy() { return !this.failed }

  private async write(message: Pick<CapturedMail, 'to' | 'subject' | 'url'>) {
    if (!this.origins.includes(new URL(message.url).origin) || message.to.length > 320 || message.subject.length > 160) {
      throw new Error('Invalid local email')
    }
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    const mail: CapturedMail = { ...message, id: randomUUID(), createdAt: new Date().toISOString() }
    const temporary = join(this.directory, `${mail.id}.pending`)
    await writeFile(temporary, JSON.stringify(mail), { flag: 'wx', mode: 0o600 })
    await rename(temporary, join(this.directory, `${mail.id}.json`))
  }

  async list(): Promise<CapturedMail[]> {
    let names: string[]
    try { names = await readdir(this.directory) } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return []
      throw error
    }
    const messages = await Promise.all(names.filter((name) => /^[a-f0-9-]{36}\.json$/.test(name)).map(async (name) => {
      try {
        const value = JSON.parse(await readFile(join(this.directory, name), 'utf8')) as CapturedMail
        if (typeof value.to !== 'string' || typeof value.subject !== 'string' || typeof value.createdAt !== 'string' || !this.origins.includes(new URL(value.url).origin)) return null
        return value
      } catch { return null }
    }))
    return messages.filter((mail): mail is CapturedMail => mail !== null).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200)
  }
}
