import { betterAuth } from 'better-auth'
import { authOptions } from './src/auth/options.js'

// Schema generation only; the running server creates a database-backed auth
// instance and supplies secrets and mail delivery through its composition root.
export const auth = betterAuth(authOptions)
