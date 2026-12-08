import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto'

// Crockford base32 without I, L, O, U: easy to read aloud and type.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export function newRoomCode(): string {
  let s = ''
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)]
  return s
}

export function newToken(): string {
  return randomBytes(16).toString('base64url')
}

export function newPairCode(): string {
  return String(randomInt(10_000)).padStart(4, '0')
}

export function newPassword(): string {
  return String(randomInt(1_000_000)).padStart(6, '0')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function tokenMatches(token: string, hash: string): boolean {
  const a = Buffer.from(hashToken(token), 'hex')
  const b = Buffer.from(hash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

export interface PasswordHash {
  salt: string
  hash: string
}

export function hashPassword(password: string): PasswordHash {
  const salt = randomBytes(16).toString('base64url')
  return { salt, hash: scryptSync(password, salt, 32).toString('base64url') }
}

export function passwordMatches(password: string, stored: PasswordHash): boolean {
  const a = scryptSync(password, stored.salt, 32)
  const b = Buffer.from(stored.hash, 'base64url')
  return a.length === b.length && timingSafeEqual(a, b)
}
