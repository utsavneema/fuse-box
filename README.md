# Fuse Box

A **provably-fair 3-reel slot** whose return to player is **computed exactly** — every one of the
27,000 reel-stop combinations is evaluated — and whose every spin can be re-computed in the browser
with the same code the server runs. **Play money only.**

```
docker compose up        # → http://localhost:5273   (API on :4100)
```

Demo logins: `alice / password123`, `admin / admin12345`.

## 🎥 Project Demo
https://github.com/user-attachments/assets/2d02d534-939d-4e9a-b3ff-149d7cd5a1ab

---

## The math model (`fusebox-v1`)

| | |
|---|---|
| Layout | 3 reels × 3 rows, 5 paylines (3 rows + 2 diagonals), wins add up |
| Symbols | **FUSE** (wild), SPARK, BATTERY, BULB, PLUG, SWITCH — 30 stops per reel (1 / 2 / 3 / 5 / 8 / 11) |
| Paytable | three on a line, × total bet: FUSE 120 · SPARK 20 · BATTERY 8 · BULB 4 · PLUG 2 · SWITCH 1 |
| **RTP** | **96.0556%** = 25,935 / 27,000 — exact, from exhaustive enumeration |
| Hit frequency | 42.21% (any line pays) · 21.67% of spins return more than the stake |
| Max win | 124× bet · σ ≈ 2.59 |

The full **[par sheet](docs/par-sheet.md)** (per-symbol RTP contribution, outcome distribution) is
generated from code: `docker compose run --rm install npm run par-sheet`.

Two independent checks keep the published number honest:
1. **Enumeration** — `analyzeModel()` walks all 30³ stop combinations.
2. **Closed form** — a single line's return depends only on symbol *counts*
   (`P(line = X) = Π(countᵢ(X) + wildsᵢ)/30³ − Π wildsᵢ/30³`), so a test recomputes RTP that way and
   asserts both agree to the unit.

A 200k-spin simulation test then checks that the real RNG converges on it.

## Provably fair

- Before spinning you see `sha256(serverSeed)`; you can set your own client seed.
- Reel *i* stops at `floor(rᵢ · 30)` with `rᵢ` = first 52 bits of `HMAC_SHA256(serverSeed, "clientSeed:nonce:i") / 2⁵²`.
- Rotating your seed reveals the old server seed, and the History page verifies every past spin
  (hash, stops and payout) in your browser. Each spin records its `model_version`, so old spins stay
  verifiable even if the model changes.

## Engineering

| Area | What it shows |
|---|---|
| **Ajv everywhere** | Env config at boot → request body/query/params → each service's own input schema → every response. Response schemas are whitelists (`removeAdditional: 'all'`), so an unrevealed seed cannot leak; a response that breaks its contract fails closed. |
| **Money safety** | `BIGINT` minor units with `CHECK (balance >= 0)`; debit is one conditional `UPDATE … WHERE balance >= $amount`; append-only ledger with idempotent credits; `SUM(ledger) = balance` asserted in tests. |
| **Concurrency** | The player's seed row is locked per spin, so parallel spins never reuse a nonce (tested with 15 concurrent spins). |
| **Right-sized infra** | No Redis, no sockets — a spin is one request that returns the new balance. The faucet cooldown is an atomic conditional `UPDATE`, not a cache key. |
| **Honest animation** | The reels are rendered from the real strips and decelerate onto the server's stop positions, so what you see is the actual result. |
| **Tests** | Vitest everywhere: exact RTP, closed-form cross-check, wild rules, RNG uniformity, verification, settlement vs the shared engine, ledger invariant, concurrency, validation, authz — plus web unit tests for the reel engine, formatting, payline geometry and in-browser verification. |
| **TypeScript** | Strict TypeScript across all three workspaces. Node 22 runs the API's `.ts` files directly (type stripping), so there is no build step; `npm run typecheck` checks everything. |

```
apps/api/            Express 5 API in TypeScript — config, libs (ajv, ServiceBase, db), schemas, services, controllers, routes
apps/web/            React 19 + Vite + Tailwind CSS v4, in TypeScript — Play, History (+verify), Fairness (par sheet), Wallet, Admin
packages/slot-math/  isomorphic model, RNG, evaluation, exact analyzer, par-sheet script (+ tests)
docs/                design, execution plan, progress log, par sheet
```

## Running

Everything runs in Docker on Node 22 (22.18 or newer, for native TypeScript).

```
docker compose up                          # postgres, deps, migrate+seed, api, web
docker compose run --rm install npm test   # all tests (isolated fusebox_test database; stack up)
docker compose run --rm install npm run typecheck   # TypeScript check of every workspace
docker compose down -v                     # stop and wipe data
```

| Service | URL |
|---|---|
| Web | http://localhost:5273 |
| API | http://localhost:4100/api/v1 (health: `/health`) |
| Postgres | `localhost:5434` (fusebox / fusebox) |

API contract: [docs/01-design.md §6](docs/01-design.md).
