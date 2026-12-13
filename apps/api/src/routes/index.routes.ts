import { Router } from 'express'
import { validate } from '#src/middlewares/validate.middleware.ts'
import { authenticate, requireRole } from '#src/middlewares/auth.middleware.ts'
import { authSchemas } from '#src/schemas/auth.schema.ts'
import { walletSchemas } from '#src/schemas/wallet.schema.ts'
import { slotsSchemas } from '#src/schemas/slots.schema.ts'
import { adminSchemas } from '#src/schemas/admin.schema.ts'
import { AuthController } from '#src/controllers/auth.controller.ts'
import { WalletController } from '#src/controllers/wallet.controller.ts'
import { SlotsController } from '#src/controllers/slots.controller.ts'
import { AdminController } from '#src/controllers/admin.controller.ts'

// Every route reads as: auth → validate(request schema) → controller (→ send with response schema).
export const apiRouter = Router()

apiRouter.post('/auth/register', validate(authSchemas.register.request), AuthController.register)
apiRouter.post('/auth/login', validate(authSchemas.login.request), AuthController.login)
apiRouter.get('/auth/me', authenticate(), AuthController.me)

apiRouter.get('/wallet', authenticate(), WalletController.balance)
apiRouter.get('/wallet/ledger', authenticate(), validate(walletSchemas.ledger.request), WalletController.ledger)
apiRouter.post('/wallet/faucet', authenticate(), validate(walletSchemas.faucet.request), WalletController.faucet)

apiRouter.get('/slots/model', SlotsController.model)
apiRouter.post('/slots/spins', authenticate(), validate(slotsSchemas.spin.request), SlotsController.spin)
apiRouter.get('/slots/spins', authenticate(), validate(slotsSchemas.listSpins.request), SlotsController.listSpins)
apiRouter.get('/slots/seed', authenticate(), SlotsController.seed)
apiRouter.post('/slots/seed/rotate', authenticate(), validate(slotsSchemas.rotateSeed.request), SlotsController.rotateSeed)

const admin = Router()
admin.use(authenticate(), requireRole('admin'))
admin.get('/settings', AdminController.getSettings)
admin.patch('/settings', validate(adminSchemas.updateSettings.request), AdminController.updateSettings)
admin.get('/stats', AdminController.stats)
apiRouter.use('/admin', admin)
