import type { Request, Response } from 'express'
import { createContext } from '#src/libs/context.ts'
import { send } from '#src/helpers/response.helpers.ts'
import { walletSchemas } from '#src/schemas/wallet.schema.ts'
import { GetWalletService } from '#src/services/wallet/getWallet.service.ts'
import { ListLedgerService } from '#src/services/wallet/listLedger.service.ts'
import { ClaimFaucetService } from '#src/services/wallet/claimFaucet.service.ts'

export class WalletController {
  static async balance (req: Request, res: Response) {
    const result = await GetWalletService.run({ userId: req.user.id }, createContext({ log: req.log }))
    send(res, 200, result, walletSchemas.balance.response)
  }

  static async ledger (req: Request, res: Response) {
    const result = await ListLedgerService.run({ userId: req.user.id, ...req.valid.query }, createContext({ log: req.log }))
    send(res, 200, result, walletSchemas.ledger.response)
  }

  static async faucet (req: Request, res: Response) {
    const result = await ClaimFaucetService.run({ userId: req.user.id }, createContext({ log: req.log }))
    send(res, 200, result, walletSchemas.faucet.response)
  }
}
