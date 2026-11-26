import { ServiceBase } from '#src/libs/serviceBase.js'
import { getSettings } from '#src/helpers/settings.helpers.js'

export class GetSettingsService extends ServiceBase {
  async run () {
    return { settings: await getSettings(this.ctx) }
  }
}
