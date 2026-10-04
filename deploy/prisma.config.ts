import { defineConfig } from 'prisma/config'

// This file is copied into the runtime image. It never loads a local env file
// or imports build-only TypeScript source.
export default defineConfig({
  schema: '../apps/api/prisma/schema.prisma',
  migrations: { path: '../apps/api/prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL },
})
