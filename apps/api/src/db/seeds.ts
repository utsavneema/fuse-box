import { RegisterService } from '#src/services/auth/register.service.ts'
import type { Context, Db } from '#src/libs/context.ts'
import type { Role } from '#src/db/rows.ts'

export const DEFAULT_SETTINGS = { minBet: 100, maxBet: 20000 } // 1.00 – 200.00

export const seedSettings = (db: Db) => db.query(
  'INSERT INTO settings (min_bet, max_bet) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING',
  [DEFAULT_SETTINGS.minBet, DEFAULT_SETTINGS.maxBet]
)

export const seedDemoUsers = async (ctx: Context, adminPassword: string): Promise<void> => {
  const users: Array<{ username: string, password: string, role: Role }> = [
    { username: 'admin', password: adminPassword, role: 'admin' },
    { username: 'alice', password: 'password123', role: 'player' },
    { username: 'bob', password: 'password123', role: 'player' }
  ]
  for (const user of users) {
    const { rows } = await ctx.db.query('SELECT 1 FROM users WHERE username = $1', [user.username])
    if (!rows.length) await RegisterService.run(user, ctx)
  }
}
