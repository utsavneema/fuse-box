# Fuse Box — Execution Plan

| # | Phase | Done when |
|---|---|---|
| 1 | Workspace + Docker (postgres, install, migrate, api, web) | `docker compose up postgres` healthy |
| 2 | `packages/slot-math`: model, provably-fair stops, evaluation, exact analyzer, par-sheet script | RTP test = 25935/27000; par sheet generated |
| 3 | API foundation: Ajv env/request/service/response, ServiceBase + transactions, migration, seed | `/health` 200, migrations clean |
| 4 | Auth, wallet (ledger, faucet with DB cooldown) | integration tests pass |
| 5 | Slots: model endpoint, spin, history, seed get/rotate | spins match the shared engine; ledger invariant; concurrency |
| 6 | Admin: settings, stats (actual vs theoretical RTP) | authz + validation tests |
| 7 | Web: Play (animated reels landing on server stops), History + verify, Fairness/par sheet, Wallet, Admin | browser smoke test, phone width |
| 8 | README, final clean `docker compose up` | from-scratch run works |
