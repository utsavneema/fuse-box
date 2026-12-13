import { pool } from '#src/libs/db.ts'
import { migrate } from '#src/db/migrator.ts'

try {
  await migrate(pool)
  console.info('migrations up to date')
} finally {
  await pool.end()
}
