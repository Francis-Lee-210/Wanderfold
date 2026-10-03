import type { AppConfig } from './config.js'
import { createDatabase } from './database.js'
import { createAuth } from './auth/auth.js'
import { MailCapture } from './mail/capture.js'
import { ResendMail } from './mail/resend.js'
import { SavedVersionStore } from './versions/store.js'
import { DraftStore } from './drafts/store.js'
import { PlaytestStore } from './playtests/store.js'
import { PlaytestThrottle } from './playtests/throttle.js'
import { PublishingStore } from './publishing/store.js'
import { PublicPlayStore } from './public-play/store.js'
import { CommunityStore } from './community/store.js'

export function createServices(config: AppConfig, options: { clock?: () => Date } = {}) {
  const database = createDatabase(config.databaseUrl)
  const mail = config.mailProvider ? new ResendMail(database, config.mailProvider, [config.authUrl, config.webOrigin]) : new MailCapture(config.mailDirectory, [config.authUrl, config.webOrigin])
  return { config, database, mail, auth: createAuth(config, database, mail), drafts: new DraftStore(database), versions: new SavedVersionStore(database), playtests: new PlaytestStore(database, { pinSecret: config.pinSecret, clock: options.clock }), playtestThrottle: new PlaytestThrottle(database, config.pinSecret, options.clock), publishing: new PublishingStore(database, config.adminUserIds, options.clock), publicPlays: new PublicPlayStore(database, options.clock), community: new CommunityStore(database, config.adminUserIds, options.clock) }
}

export type Services = ReturnType<typeof createServices>
