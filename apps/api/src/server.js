import http from 'node:http'
import { config } from '#src/config/env.js'
import { logger } from '#src/libs/logger.js'
import { pool } from '#src/libs/db.js'
import { createApp } from '#src/app.js'

const server = http.createServer(createApp())
server.listen(config.PORT, () => logger.info({ port: config.PORT }, 'fuse box api listening'))

const shutdown = async (signal) => {
  logger.info({ signal }, 'shutting down api')
  server.close()
  await pool.end()
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
