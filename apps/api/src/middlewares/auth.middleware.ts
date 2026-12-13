import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { errors } from '#src/errors/app.error.ts'
import { verifyToken } from '#src/helpers/token.helpers.ts'
import type { Role } from '#src/db/rows.ts'

const readBearer = (req: Request): string | null => {
  const header = req.headers.authorization ?? ''
  const [scheme, token] = header.split(' ')
  return scheme === 'Bearer' && token ? token : null
}

export const authenticate = ({ optional = false }: { optional?: boolean } = {}): RequestHandler => function authenticateMiddleware (req: Request, res: Response, next: NextFunction) {
  const token = readBearer(req)
  if (!token) return optional ? next() : next(errors.unauthorized())
  try {
    req.user = verifyToken(token)
    next()
  } catch {
    next(errors.unauthorized('Session expired or invalid, please log in again'))
  }
}

export const requireRole = (role: Role): RequestHandler => function requireRoleMiddleware (req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== role) return next(errors.forbidden())
  next()
}
