import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { buildApp } from '../src/app.js'
import { webRoutes } from '../src/http/web.js'

it('refreshes real page routes without turning API errors and asset misses into HTML', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'swaybound-web-'))
  await mkdir(join(directory, 'assets'))
  await writeFile(join(directory, 'index.html'), '<!doctype html><title>Swaybound</title>')
  await writeFile(join(directory, 'assets/app-12345678.js'), 'window.test = true')
  await writeFile(join(directory, 'art.png'), 'fixture')
  const app = buildApp()
  app.register(async web => webRoutes(web, directory))
  try {
    for (const url of ['/', '/account', '/reset-password?token=private', '/learn', '/projects/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '/community/stages/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/versions/2']) {
      const response = await app.inject({ url })
      expect(response.statusCode, url).toBe(200)
      expect(response.headers['content-type']).toContain('text/html')
      expect(response.headers['cache-control']).toBe('no-cache')
    }
    for (const url of ['/api/v1/missing', '/assets/missing.js', '/.env', '/unknown', '/community/stages/not-a-uuid', '/community/stages/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/versions/201', '/%2e%2e/package.json']) {
      const response = await app.inject({ url })
      expect(response.statusCode, url).toBe(404)
      expect(response.headers['content-type']).not.toContain('text/html')
    }
    expect((await app.inject({ method: 'POST', url: '/account' })).statusCode).toBe(404)
    expect((await app.inject('/api/v1/health')).json()).toEqual({ status: 'ok' })
    expect((await app.inject('/assets/app-12345678.js')).headers['cache-control']).toContain('immutable')
    expect((await app.inject('/art.png')).headers['cache-control']).toBe('no-cache')
  } finally { await app.close(); await rm(directory, { recursive: true, force: true }) }
})
