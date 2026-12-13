import { MODEL } from '@fuse-box/slot-math'
import type { Model } from '@fuse-box/slot-math'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import { getSettings } from '#src/helpers/settings.helpers.ts'
import type { Settings } from '#src/helpers/settings.helpers.ts'
import { MODEL_STATS } from '#src/helpers/slots.helpers.ts'

export class GetModelService extends ServiceBase<Record<string, never>, { model: Model, stats: typeof MODEL_STATS, settings: Settings }> {
  async run () {
    return { model: MODEL, stats: MODEL_STATS, settings: await getSettings(this.ctx) }
  }
}
