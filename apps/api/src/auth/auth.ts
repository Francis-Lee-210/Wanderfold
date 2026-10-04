import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { isCreationPasswordValid, PASSWORD_POLICY_ERROR } from '@journalocracy/contracts'
import type { AppConfig } from '../config.js'
import type { Database } from '../database.js'
import type { MailCapture } from '../mail/capture.js'
import { mailSubjects } from '../mail/template.js'
import { authOptions } from './options.js'
import { identityPlugin, isInternalEmail } from './identity.js'
import { randomUUID } from 'node:crypto'

export function createAuth(config: AppConfig, database: Database, mail: MailCapture) {
  return betterAuth({
    ...authOptions,
    database: prismaAdapter(database, { provider: 'postgresql' }),
    baseURL: config.authUrl,
    secret: config.authSecret,
    trustedOrigins: [config.webOrigin, config.authUrl],
    plugins: [identityPlugin(config, database, mail)],
    hooks: {
      before: createAuthMiddleware(async context => {
        // Generic provider mutations would skip the application's current-
        // password and pending-email workflow. Only the scoped endpoints below
        // may alter login identifiers or passwords.
        if (['/update-user', '/change-email', '/change-password'].includes(context.path)) {
          throw new APIError('NOT_FOUND', { code: 'NOT_FOUND', message: 'Use account management to update login information' })
        }
        if (['/sign-up/email', '/sign-in/email'].includes(context.path) && typeof context.body?.email === 'string') {
          context.body.email = context.body.email.trim().toLowerCase()
          if (isInternalEmail(context.body.email)) throw new APIError('BAD_REQUEST', { code: 'INVALID_EMAIL', message: 'Enter a valid email address' })
        }
        if (['/request-password-reset', '/send-verification-email'].includes(context.path) && typeof context.body?.email === 'string') {
          const email = context.body.email.trim().toLowerCase()
          const current = await database.user.findUnique({ where: { email }, select: { emailEnabled: true, emailVerified: true } })
          // An unavailable recovery identifier follows the provider's unknown-
          // email path. No synthetic address is ever mailed or recoverable.
          context.body.email = isInternalEmail(email) || (context.path === '/request-password-reset' && current && (!current.emailEnabled || !current.emailVerified))
            ? `${randomUUID()}@unavailable.swaybound.invalid` : email
        }
        // Run before user creation or reset-token consumption. Do not apply
        // creation rules to sign-in: older account passwords remain valid.
        const password: unknown = context.path === '/sign-up/email' ? context.body?.password
          : context.path === '/reset-password' ? context.body?.newPassword : undefined
        if ((context.path === '/sign-up/email' || context.path === '/reset-password') && !isCreationPasswordValid(password)) {
          throw new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD_POLICY', message: PASSWORD_POLICY_ERROR })
        }
      }),
    },
    advanced: { ...authOptions.advanced, useSecureCookies: config.production, ipAddress: { ipAddressHeaders: ['x-swaybound-client-ip'] } },
    emailVerification: {
      ...authOptions.emailVerification,
      sendVerificationEmail: async ({ user, url }) => {
        if (!isInternalEmail(user.email)) mail.enqueue({ to: user.email, subject: mailSubjects.verification, url })
      },
    },
    emailAndPassword: {
      ...authOptions.emailAndPassword,
      sendResetPassword: async ({ user, url }) => {
        if (user.emailVerified && !isInternalEmail(user.email)) mail.enqueue({ to: user.email, subject: mailSubjects.passwordReset, url })
      },
      onPasswordReset: async ({ user }) => { await database.emailChange.deleteMany({ where: { userId: user.id } }) },
    },
  })
}

export type Auth = ReturnType<typeof createAuth>
