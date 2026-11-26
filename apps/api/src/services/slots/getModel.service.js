import { MODEL } from '@fuse-box/slot-math'
import { ServiceBase } from '#src/libs/serviceBase.js'
import { getSettings } from '#src/helpers/settings.helpers.js'
import { MODEL_STATS } from '#src/helpers/slots.helpers.js'

export class GetModelService extends ServiceBase {
  async run () {
    return { model: MODEL, stats: MODEL_STATS, settings: await getSettings(this.ctx) }
  }
}
