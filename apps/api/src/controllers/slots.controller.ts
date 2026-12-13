import type { Request, Response } from 'express'
import { createContext } from '#src/libs/context.ts'
import { send } from '#src/helpers/response.helpers.ts'
import { slotsSchemas } from '#src/schemas/slots.schema.ts'
import { GetModelService } from '#src/services/slots/getModel.service.ts'
import { SpinService } from '#src/services/slots/spin.service.ts'
import { ListSpinsService } from '#src/services/slots/listSpins.service.ts'
import { GetSeedService } from '#src/services/slots/getSeed.service.ts'
import { RotateSeedService } from '#src/services/slots/rotateSeed.service.ts'

export class SlotsController {
  static async model (req: Request, res: Response) {
    send(res, 200, await GetModelService.run({}, createContext({ log: req.log })), slotsSchemas.model.response)
  }

  static async spin (req: Request, res: Response) {
    const result = await SpinService.run({ userId: req.user.id, ...req.valid.body }, createContext({ log: req.log }))
    send(res, 201, result, slotsSchemas.spin.response)
  }

  static async listSpins (req: Request, res: Response) {
    const result = await ListSpinsService.run({ userId: req.user.id, ...req.valid.query }, createContext({ log: req.log }))
    send(res, 200, result, slotsSchemas.listSpins.response)
  }

  static async seed (req: Request, res: Response) {
    send(res, 200, await GetSeedService.run({ userId: req.user.id }, createContext({ log: req.log })), slotsSchemas.seed.response)
  }

  static async rotateSeed (req: Request, res: Response) {
    const result = await RotateSeedService.run({ userId: req.user.id, ...req.valid.body }, createContext({ log: req.log }))
    send(res, 200, result, slotsSchemas.rotateSeed.response)
  }
}
