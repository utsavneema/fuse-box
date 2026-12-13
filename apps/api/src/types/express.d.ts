import type { AuthUser } from '#src/helpers/token.helpers.ts'

declare global {
  namespace Express {
    interface Request {
      /** Set by authenticate() before any protected controller runs. */
      user: AuthUser
      /** Validated, defaulted copies of body / query / params, set by validate(). */
      valid: { body?: any, query?: any, params?: any }
    }
  }
}

export {}
