import type { Request, Response } from 'express'
import { createContext } from '#src/libs/context.ts'
import { send } from '#src/helpers/response.helpers.ts'
import { adminSchemas } from '#src/schemas/admin.schema.ts'
import { GetSettingsService } from '#src/services/admin/getSettings.service.ts'
import { UpdateSettingsService } from '#src/services/admin/updateSettings.service.ts'
import { GetStatsService } from '#src/services/admin/getStats.service.ts'

export class AdminController {
  static async getSettings (req: Request, res: Response) {
    send(res, 200, await GetSettingsService.run({}, createContext({ log: req.log })), adminSchemas.getSettings.response)
  }

  static async updateSettings (req: Request, res: Response) {
    send(res, 200, await UpdateSettingsService.run(req.valid.body, createContext({ log: req.log })), adminSchemas.updateSettings.response)
  }

  static async stats (req: Request, res: Response) {
    send(res, 200, await GetStatsService.run({}, createContext({ log: req.log })), adminSchemas.stats.response)
  }
}
