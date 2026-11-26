import { Router } from 'express'
import { validate } from '#src/middlewares/validate.middleware.js'
import { authenticate, requireRole } from '#src/middlewares/auth.middleware.js'
import { authSchemas } from '#src/schemas/auth.schema.js'
import { walletSchemas } from '#src/schemas/wallet.schema.js'
import { slotsSchemas } from '#src/schemas/slots.schema.js'
import { adminSchemas } from '#src/schemas/admin.schema.js'
import { AuthController } from '#src/controllers/auth.controller.js'
import { WalletController } from '#src/controllers/wallet.controller.js'
import { SlotsController } from '#src/controllers/slots.controller.js'
import { AdminController } from '#src/controllers/admin.controller.js'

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
