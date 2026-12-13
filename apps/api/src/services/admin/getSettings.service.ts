import { ServiceBase } from '#src/libs/serviceBase.ts'
import { getSettings } from '#src/helpers/settings.helpers.ts'
import type { Settings } from '#src/helpers/settings.helpers.ts'

export class GetSettingsService extends ServiceBase<Record<string, never>, { settings: Settings }> {
  async run () {
    return { settings: await getSettings(this.ctx) }
  }
}
