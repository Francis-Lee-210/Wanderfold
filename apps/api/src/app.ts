import Fastify, { type FastifyServerOptions } from 'fastify'

const healthResponseSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['status'],
  properties: {
    status: { type: 'string', const: 'ok' },
  },
} as const

export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options)

  app.get(
    '/api/v1/health',
    {
      schema: {
        response: {
          200: healthResponseSchema,
        },
      },
    },
    async () => ({ status: 'ok' }),
  )

  return app
}
