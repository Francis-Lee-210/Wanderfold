import type { BetterAuthOptions } from 'better-auth'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@journalocracy/contracts'

// Shared by runtime and the official schema generator. No user-submitted role
// or external identity provider is enabled by this local configuration.
export const authOptions = {
  appName: 'Swaybound',
  user: {
    additionalFields: {
      username: { type: 'string', required: false, unique: true, input: false },
      emailEnabled: { type: 'boolean', required: true, defaultValue: true, input: false, returned: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 3600,
  },
  emailVerification: { sendOnSignUp: true, sendOnSignIn: true, expiresIn: 3600 },
  session: { expiresIn: 604800, updateAge: 86400, cookieCache: { enabled: false } },
  advanced: {
    cookiePrefix: 'swaybound',
    defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' },
  },
  rateLimit: {
    enabled: true, storage: 'database', window: 60, max: 60,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 5 },
      '/sign-in/identity': { window: 60, max: 5 },
      '/sign-up/identity': { window: 60, max: 5 },
      '/account/username': { window: 60, max: 5 },
      '/account/email': { window: 60, max: 3 },
      '/account/password': { window: 60, max: 5 },
      '/request-password-reset': { window: 60, max: 3 },
      '/request-identity-password-reset': { window: 60, max: 3 },
    },
  },
  logger: { disabled: true },
} satisfies BetterAuthOptions
