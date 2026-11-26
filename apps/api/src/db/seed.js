import { config } from '#src/config/env.js'
import { pool } from '#src/libs/db.js'
import { createContext } from '#src/libs/context.js'
import { seedDemoUsers, seedSettings } from '#src/db/seeds.js'

try {
  await seedSettings(pool)
  await seedDemoUsers(createContext(), config.ADMIN_PASSWORD)
  console.info('seed complete (admin, alice, bob)')
} finally {
  await pool.end()
}
