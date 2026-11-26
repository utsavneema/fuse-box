import { createContext } from '#src/libs/context.js'
import { send } from '#src/helpers/response.helpers.js'
import { adminSchemas } from '#src/schemas/admin.schema.js'
import { GetSettingsService } from '#src/services/admin/getSettings.service.js'
import { UpdateSettingsService } from '#src/services/admin/updateSettings.service.js'
import { GetStatsService } from '#src/services/admin/getStats.service.js'

export class AdminController {
  static async getSettings (req, res) {
    send(res, 200, await GetSettingsService.run({}, createContext({ log: req.log })), adminSchemas.getSettings.response)
  }

  static async updateSettings (req, res) {
    send(res, 200, await UpdateSettingsService.run(req.valid.body, createContext({ log: req.log })), adminSchemas.updateSettings.response)
  }

  static async stats (req, res) {
    send(res, 200, await GetStatsService.run({}, createContext({ log: req.log })), adminSchemas.stats.response)
  }
}
