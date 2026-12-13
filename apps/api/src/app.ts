import express from 'express'
import type { Express } from 'express'
import helmet from 'helmet'
import cors from 'cors'
import { pinoHttp } from 'pino-http'
import { config } from '#src/config/env.ts'
import { logger } from '#src/libs/logger.ts'
import { pool } from '#src/libs/db.ts'
import { apiRouter } from '#src/routes/index.routes.ts'
import { errorMiddleware, notFoundMiddleware } from '#src/middlewares/error.middleware.ts'

export const createApp = (): Express => {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({ origin: config.CORS_ORIGIN }))
  app.use(express.json({ limit: '16kb' }))
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/health' } }))

  app.get('/health', async (req, res) => {
    await pool.query('SELECT 1')
    res.json({ status: 'ok' })
  })

  app.use('/api/v1', apiRouter)
  app.use(notFoundMiddleware)
  app.use(errorMiddleware)
  return app
}
