import type { Logger } from 'pino'
import type { QueryResult, QueryResultRow } from 'pg'
import { pool } from '#src/libs/db.ts'
import { logger } from '#src/libs/logger.ts'

/** The part of a pg Pool / PoolClient that services use. */
export interface Db {
  query: <R extends QueryResultRow = any>(text: string, values?: unknown[]) => Promise<QueryResult<R>>
}

export interface Context {
  db: Db
  log: Logger
  now: () => Date
  inTransaction: boolean
  afterCommit: (hook: () => unknown) => void
}

/** Everything a service may touch. `now` is injectable so tests control time. */
export const createContext = (overrides: Partial<Context> = {}): Context => {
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
