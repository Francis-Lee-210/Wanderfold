import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { FastifyInstance } from 'fastify'
import fastifyStatic from '@fastify/static'

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}'
const page = new RegExp(`^(?:/|/(?:account|reset-password|learn)/?|/projects/${uuid}/?|/community(?:/(?:authoring|reports|moderation|blocked)|/(?:authors|manage|review)/${uuid}|/stages/${uuid}(?:/versions/(?:[1-9][0-9]?|1[0-9]{2}|200))?)?/?)$`, 'i')

/** Serve only the build directory; a missing asset or API route is never HTML. */
export async function webRoutes(app: FastifyInstance, directory: string) {
  const index = await stat(join(directory, 'index.html'))
  if (!index.isFile()) throw new Error('Web build is missing index.html')
  await app.register(fastifyStatic, {
    root: directory, index: false, redirect: false,
    // Revalidate public artwork and the legacy runtime URL. Vite's imported
    // assets (including the compiled Dart runtime) have content-hashed names.
    maxAge: 0, cacheControl: false,
    setHeaders(response, path) {
      const immutable = /[/\\]assets[/\\][^/\\]+-[A-Za-z0-9_-]{8,}\.[a-z0-9]+$/i.test(path)
      response.header('Cache-Control', immutable ? 'public, max-age=31536000, immutable' : 'no-cache')
      response.header('X-Content-Type-Options', 'nosniff')
      response.header('Referrer-Policy', 'no-referrer')
    },
  })
  app.get('/', (_request, reply) => reply.header('Cache-Control', 'no-cache').sendFile('index.html'))
  app.setNotFoundHandler((request, reply) => {
    const pathname = request.url.split('?')[0]
    if (['GET', 'HEAD'].includes(request.method) && page.test(pathname)) {
      return reply.header('Cache-Control', 'no-cache').sendFile('index.html')
    }
    return reply.code(404).header('Cache-Control', 'no-store').send({ code: 'NOT_FOUND', message: 'Route not found' })
  })
}
