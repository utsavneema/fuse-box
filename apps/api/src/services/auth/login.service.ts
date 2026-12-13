import bcrypt from 'bcryptjs'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import { errors } from '#src/errors/app.error.ts'
import type { AuthUser } from '#src/helpers/token.helpers.ts'
import type { UserRow } from '#src/db/rows.ts'

// Compared against when the user does not exist, so response time doesn't reveal valid usernames.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-password', 10)

export class LoginService extends ServiceBase<{ username: string, password: string }, AuthUser> {
  static schema = {
    type: 'object',
    required: ['username', 'password'],
    properties: { username: { type: 'string' }, password: { type: 'string' } },
    additionalProperties: false
  }

  async run () {
    const { username, password } = this.args
    const { rows } = await this.ctx.db.query<Pick<UserRow, 'id' | 'username' | 'role' | 'password_hash'>>(
      'SELECT id, username, role, password_hash FROM users WHERE username = $1',
      [username.toLowerCase()]
    )
    const user = rows[0]
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH)
    if (!user || !ok) throw errors.unauthorized('Invalid username or password')
    return { id: user.id, username: user.username, role: user.role }
  }
}
