/**
 * Password generation and validation utilities
 */

const crypto = require('crypto')

/**
 * Default password length
 */
export const DEFAULT_PASSWORD_LENGTH = 16

/**
 * Character sets for password generation
 */
const CHAR_SETS = {
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?'
}

/**
 * Generate a cryptographically secure random password
 *
 * @param length - Length of the password (default: 16)
 * @param options - Options for character sets to include
 * @returns Random password string
 */
export function generateRandomPassword(
  length: number = DEFAULT_PASSWORD_LENGTH,
  options: {
    includeLowercase?: boolean
    includeUppercase?: boolean
    includeNumbers?: boolean
    includeSymbols?: boolean
  } = {}
): string {
  const {
    includeLowercase = true,
    includeUppercase = true,
    includeNumbers = true,
    includeSymbols = true
  } = options

  let charset = ''
  if (includeLowercase) charset += CHAR_SETS.lowercase
  if (includeUppercase) charset += CHAR_SETS.uppercase
  if (includeNumbers) charset += CHAR_SETS.numbers
  if (includeSymbols) charset += CHAR_SETS.symbols

  if (charset.length === 0) {
    throw new Error('At least one character set must be included')
  }

  if (length < 8) {
    throw new Error('Password length must be at least 8 characters')
  }

  let password = ''
  const randomValues = crypto.randomBytes(length)

  for (let i = 0; i < length; i++) {
    const randomIndex = randomValues[i] % charset.length
    password += charset[randomIndex]
  }

  // Ensure at least one character from each selected set is included
  if (includeLowercase && !/[a-z]/.test(password)) {
    const pos = crypto.randomInt(0, length)
    const char = CHAR_SETS.lowercase[crypto.randomInt(0, CHAR_SETS.lowercase.length)]
    password = password.substring(0, pos) + char + password.substring(pos + 1)
  }
  if (includeUppercase && !/[A-Z]/.test(password)) {
    const pos = crypto.randomInt(0, length)
    const char = CHAR_SETS.uppercase[crypto.randomInt(0, CHAR_SETS.uppercase.length)]
    password = password.substring(0, pos) + char + password.substring(pos + 1)
  }
  if (includeNumbers && !/[0-9]/.test(password)) {
    const pos = crypto.randomInt(0, length)
    const char = CHAR_SETS.numbers[crypto.randomInt(0, CHAR_SETS.numbers.length)]
    password = password.substring(0, pos) + char + password.substring(pos + 1)
  }
  if (includeSymbols && !/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) {
    const pos = crypto.randomInt(0, length)
    const char = CHAR_SETS.symbols[crypto.randomInt(0, CHAR_SETS.symbols.length)]
    password = password.substring(0, pos) + char + password.substring(pos + 1)
  }

  return password
}

/**
 * Validate password strength
 *
 * @param password - Password to validate
 * @returns Validation result with strength score
 */
export interface PasswordStrengthResult {
  valid: boolean
  strength: 'weak' | 'medium' | 'strong' | 'very-strong'
  score: number
  errors: string[]
}

export function validatePasswordStrength(password: string): PasswordStrengthResult {
  const errors: string[] = []
  let score = 0

  // Length check
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  } else if (password.length >= 12) {
    score += 2
  } else {
    score += 1
  }

  // Character variety checks
  if (/[a-z]/.test(password)) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password)) score += 1

  // Determine strength
  let strength: PasswordStrengthResult['strength'] = 'weak'
  if (score >= 5) strength = 'very-strong'
  else if (score >= 4) strength = 'strong'
  else if (score >= 3) strength = 'medium'

  return {
    valid: errors.length === 0 && score >= 3,
    strength,
    score,
    errors
  }
}

/**
 * Hash password using SHA-256 (for storage)
 * Note: This is NOT suitable for production password storage.
 * Use bcrypt or argon2 for production.
 *
 * @param password - Password to hash
 * @returns Hashed password
 */
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex')
}

/**
 * Verify password against hash
 *
 * @param password - Password to verify
 * @param hash - Hash to compare against
 * @returns True if password matches hash
 */
export function verifyPassword(password: string, hash: string): boolean {
  const passwordHash = hashPassword(password)
  return passwordHash === hash
}
