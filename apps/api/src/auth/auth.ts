import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import type { AppConfig } from '../config.js'
import type { Database } from '../database.js'
import type { MailCapture } from '../mail/capture.js'
import { authOptions } from './options.js'

export function createAuth(config: AppConfig, database: Database, mail: MailCapture) {
  return betterAuth({
    ...authOptions,
    database: prismaAdapter(database, { provider: 'postgresql' }),
    baseURL: config.authUrl,
    secret: config.authSecret,
    trustedOrigins: [config.webOrigin, config.authUrl],
    advanced: { ...authOptions.advanced, ipAddress: { ipAddressHeaders: ['x-swaybound-client-ip'] } },
    emailVerification: {
      ...authOptions.emailVerification,
      sendVerificationEmail: async ({ user, url }) => {
        mail.enqueue({ to: user.email, subject: 'Verify your Swaybound email', url })
      },
    },
    emailAndPassword: {
      ...authOptions.emailAndPassword,
      sendResetPassword: async ({ user, url }) => {
        mail.enqueue({ to: user.email, subject: 'Reset your Swaybound password', url })
      },
    },
  })
}

export type Auth = ReturnType<typeof createAuth>
