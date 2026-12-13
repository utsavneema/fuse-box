import jwt from 'jsonwebtoken'
import type { JwtPayload, SignOptions } from 'jsonwebtoken'
import { config } from '#src/config/env.ts'
import type { Role } from '#src/db/rows.ts'

export interface AuthUser {
  id: string
  username: string
  role: Role
}

export const signToken = (user: AuthUser): string => jwt.sign(
  { sub: user.id, username: user.username, role: user.role },
  config.JWT_SECRET,
  { expiresIn: config.JWT_EXPIRES_IN as SignOptions['expiresIn'], algorithm: 'HS256' }
)

export const verifyToken = (token: string): AuthUser => {
  const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as JwtPayload & { sub: string, username: string, role: Role }
  return { id: payload.sub, username: payload.username, role: payload.role }
}
