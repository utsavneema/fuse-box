import bcrypt from 'bcryptjs'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import { errors, PG_UNIQUE_VIOLATION } from '#src/errors/app.error.ts'
import { credit } from '#src/helpers/wallet.helpers.ts'
import { createSlotSeed } from '#src/helpers/slots.helpers.ts'
import type { AuthUser } from '#src/helpers/token.helpers.ts'
import type { Role } from '#src/db/rows.ts'

export const SIGNUP_BONUS = 100000 // 1,000.00 demo credits

export class RegisterService extends ServiceBase<{ username: string, password: string, role?: Role }, { user: AuthUser, balance: number }> {
  // `role` is accepted here (seeding) but not by the HTTP schema, so nobody can register as admin.
  static schema = {
    type: 'object',
    required: ['username', 'password'],
    properties: {
      username: { type: 'string', pattern: '^[A-Za-z0-9_]{3,20}$' },
      password: { type: 'string', minLength: 8, maxLength: 72 },
      role: { type: 'string', enum: ['player', 'admin'], default: 'player' }
    },
    additionalProperties: false
  }

  static transactional = true

  async run () {
    const { username, password, role } = this.args
    const passwordHash = await bcrypt.hash(password, 10)

    let user: AuthUser
    try {
      const { rows } = await this.ctx.db.query<AuthUser>(
        'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role',
        [username.toLowerCase(), passwordHash, role]
      )
      user = rows[0]
    } catch (error) {
      if ((error as { code?: string }).code === PG_UNIQUE_VIOLATION) throw errors.conflict('USERNAME_TAKEN', 'That username is already taken')
      throw error
    }

    await this.ctx.db.query('INSERT INTO wallets (user_id) VALUES ($1)', [user.id])
    const balance = await credit(this.ctx, { userId: user.id, amount: SIGNUP_BONUS, kind: 'signup_bonus', refType: 'user', refId: user.id })
    await createSlotSeed(this.ctx, user.id)
    return { user, balance }
  }
}
