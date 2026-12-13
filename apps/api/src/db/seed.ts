import { config } from '#src/config/env.ts'
import { pool } from '#src/libs/db.ts'
import { createContext } from '#src/libs/context.ts'
import { seedDemoUsers, seedSettings } from '#src/db/seeds.ts'

try {
  await seedSettings(pool)
  await seedDemoUsers(createContext(), config.ADMIN_PASSWORD)
  console.info('seed complete (admin, alice, bob)')
} finally {
  await pool.end()
}
