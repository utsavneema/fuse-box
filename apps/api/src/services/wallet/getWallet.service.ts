import { ServiceBase } from '#src/libs/serviceBase.ts'
import { getBalance } from '#src/helpers/wallet.helpers.ts'

export class GetWalletService extends ServiceBase<{ userId: string }, { balance: number }> {
  static schema = { type: 'object', required: ['userId'], properties: { userId: { type: 'string', format: 'uuid' } }, additionalProperties: false }

  async run () {
    return { balance: await getBalance(this.ctx, this.args.userId) }
  }
}
