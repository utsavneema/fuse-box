import type { Request, Response } from 'express'
import { createContext } from '#src/libs/context.ts'
import { send } from '#src/helpers/response.helpers.ts'
import { signToken } from '#src/helpers/token.helpers.ts'
import { authSchemas } from '#src/schemas/auth.schema.ts'
import { RegisterService } from '#src/services/auth/register.service.ts'
import { LoginService } from '#src/services/auth/login.service.ts'
import { GetMeService } from '#src/services/auth/getMe.service.ts'

export class AuthController {
  static async register (req: Request, res: Response) {
    const { user } = await RegisterService.run(req.valid.body, createContext({ log: req.log }))
    send(res, 201, { token: signToken(user), user }, authSchemas.register.response)
  }

  static async login (req: Request, res: Response) {
    const user = await LoginService.run(req.valid.body, createContext({ log: req.log }))
    send(res, 200, { token: signToken(user), user }, authSchemas.login.response)
  }

  static async me (req: Request, res: Response) {
    const result = await GetMeService.run({ userId: req.user.id }, createContext({ log: req.log }))
    send(res, 200, result, authSchemas.me.response)
  }
}
