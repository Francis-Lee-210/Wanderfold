import type { Database } from '../database.js'
import { ApiError } from '../http/errors.js'
import { throttleKey } from './credentials.js'

/** PostgreSQL counters survive API restarts and serialize concurrent attempts. */
export class PlaytestThrottle {
  private database: Database
  private secret: string
  private clock: () => Date
  constructor(database: Database, secret: string, clock: () => Date = () => new Date()) { this.database = database; this.secret = secret; this.clock = clock }
  async check(scope: string, address: string, limit: number, windowSeconds = 60, area: 'playtest' | 'community' = 'playtest') {
    const now = this.clock(); const windowMs = windowSeconds * 1000
    const start = new Date(Math.floor(now.getTime() / windowMs) * windowMs)
    const expiresAt = new Date(start.getTime() + windowMs)
    const key = throttleKey(scope, address, this.secret)
    await this.database.playtestThrottle.deleteMany({ where: { expiresAt: { lte: now } } })
    const [counter] = await this.database.$queryRaw<{ count: number }[]>`
      INSERT INTO playtest_throttle (key, window_start, count, expires_at)
      VALUES (${key}, ${start}, 1, ${expiresAt})
      ON CONFLICT (key, window_start) DO UPDATE SET count = LEAST(playtest_throttle.count + 1, 1000000)
      RETURNING count
    `
    if (!counter || counter.count > limit) throw new ApiError(429, area === 'community' ? 'COMMUNITY_RATE_LIMIT' : 'PLAYTEST_RATE_LIMIT', `Too many ${area} requests. Wait before trying again.`, { retryAfter: Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000)) })
  }
}
