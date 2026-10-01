import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { isCreationPasswordValid, PASSWORD_POLICY_ERROR } from '@journalocracy/contracts'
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
    hooks: {
      before: createAuthMiddleware(async context => {
        // Run before user creation or reset-token consumption. Do not apply
        // creation rules to sign-in: older account passwords remain valid.
        const password: unknown = context.path === '/sign-up/email' ? context.body?.password
          : context.path === '/reset-password' ? context.body?.newPassword : undefined
        if ((context.path === '/sign-up/email' || context.path === '/reset-password') && !isCreationPasswordValid(password)) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD_POLICY', message: PASSWORD_POLICY_ERROR })
        }
      }),
    },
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
