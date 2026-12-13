import http from 'node:http'
import { config } from '#src/config/env.ts'
import { logger } from '#src/libs/logger.ts'
import { pool } from '#src/libs/db.ts'
import { createApp } from '#src/app.ts'

const server = http.createServer(createApp())
server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'fuse box api listening'))

const shutdown = async (signal: NodeJS.Signals) => {
  logger.info({ signal }, 'shutting down api')
  server.close()
  await pool.end()
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
