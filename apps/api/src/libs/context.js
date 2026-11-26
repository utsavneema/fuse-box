import { pool } from '#src/libs/db.js'
import { logger } from '#src/libs/logger.js'

/** Everything a service may touch. `now` is injectable so tests control time. */
export const createContext = (overrides = {}) => {
  const log = overrides.log ?? logger
  return {
    db: pool,
    log,
    now: () => new Date(),
    inTransaction: false,
    afterCommit: (hook) => {
      Promise.resolve().then(hook).catch((error) => log.error({ err: error }, 'afterCommit hook failed'))
    },
    ...overrides
  }
}
