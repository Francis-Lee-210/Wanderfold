import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from './generated/prisma/client.js'

export function createDatabase(connectionString: string) {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 8, connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000 }) })
}

export type Database = ReturnType<typeof createDatabase>
