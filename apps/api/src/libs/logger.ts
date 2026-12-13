import pino from 'pino'
import { config } from '#src/config/env.ts'

export const logger = pino({
  level: config.NODE_ENV === 'test' ? 'silent' : config.LOG_LEVEL,
  redact: ['req.headers.authorization', 'password', 'token']
})
