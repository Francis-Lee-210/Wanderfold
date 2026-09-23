import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto'

/** Raw credentials live only in the response that issues them. */
export const newPlaytestToken = () => randomBytes(32).toString('base64url')
export const newPlaytestPin = () => String(randomInt(1_000_000)).padStart(6, '0')
export const credentialHash = (token: string) => createHash('sha256').update(token, 'utf8').digest('hex')
export const pinLookup = (pin: string, secret: string) => createHmac('sha256', secret).update(`swaybound:pin:v1:${pin}`).digest('hex')
export const throttleKey = (scope: string, address: string, secret: string) => createHmac('sha256', secret).update(`swaybound:throttle:v1:${scope}:${address}`).digest('hex')
