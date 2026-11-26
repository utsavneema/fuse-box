import { createContext } from '#src/libs/context.js'
import { send } from '#src/helpers/response.helpers.js'
import { slotsSchemas } from '#src/schemas/slots.schema.js'
import { GetModelService } from '#src/services/slots/getModel.service.js'
import { SpinService } from '#src/services/slots/spin.service.js'
import { ListSpinsService } from '#src/services/slots/listSpins.service.js'
import { GetSeedService } from '#src/services/slots/getSeed.service.js'
import { RotateSeedService } from '#src/services/slots/rotateSeed.service.js'

export class SlotsController {
  static async model (req, res) {
    send(res, 200, await GetModelService.run({}, createContext({ log: req.log })), slotsSchemas.model.response)
  }

  static async spin (req, res) {
    const result = await SpinService.run({ userId: req.user.id, ...req.valid.body }, createContext({ log: req.log }))
    send(res, 201, result, slotsSchemas.spin.response)
  }

  static async listSpins (req, res) {
    const result = await ListSpinsService.run({ userId: req.user.id, ...req.valid.query }, createContext({ log: req.log }))
    send(res, 200, result, slotsSchemas.listSpins.response)
  }

  static async seed (req, res) {
    send(res, 200, await GetSeedService.run({ userId: req.user.id }, createContext({ log: req.log })), slotsSchemas.seed.response)
  }

  static async rotateSeed (req, res) {
    const result = await RotateSeedService.run({ userId: req.user.id, ...req.valid.body }, createContext({ log: req.log }))
    send(res, 200, result, slotsSchemas.rotateSeed.response)
  }
}
