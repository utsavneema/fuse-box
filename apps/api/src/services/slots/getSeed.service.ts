import { ServiceBase } from '#src/libs/serviceBase.ts'
import { lockActiveSeed } from '#src/helpers/slots.helpers.ts'

export interface CurrentSeed {
  serverSeedHash: string
  clientSeed: string
  nonce: number
}

export class GetSeedService extends ServiceBase<{ userId: string }, CurrentSeed> {
  static schema = { type: 'object', required: ['userId'], properties: { userId: { type: 'string', format: 'uuid' } }, additionalProperties: false }
  static transactional = true

  async run () {
    const seed = await lockActiveSeed(this.ctx, this.args.userId)
    return { serverSeedHash: seed.server_seed_hash, clientSeed: seed.client_seed, nonce: seed.nonce }
  }
}
