# Fuse Box — Progress Log

## 2026-11-25
- Decided: standalone repo; 3 reels × 3 rows, 5 paylines, FUSE wild; no Redis/sockets (instant game).
- Math model tuned by counts first (per-line RTP is order-independent), then reel order varied per reel:
  RTP exactly 25,935 / 27,000 = 96.0556%, hit 42.21%, max 124×. JS analyzer reproduces the Python tuning exactly.
- API built on a proven pattern (Ajv on env/request/service/response, ServiceBase unit of work).
  Faucet cooldown moved from Redis to an atomic conditional UPDATE on `users.last_faucet_at`.
- Tests: 12 slot-math + 21 API — all passing on first run. Live smoke test: spins settle correctly, Ajv rejects
  unknown fields, rotation reveals the seed.
- Web built (animated reels landing on the server's stops, paylines overlay, History + in-browser verify, Fairness
  par sheet, Wallet, Admin). Browser smoke test against the real API: a 5× two-line win rendered correctly, landed
  grid matched the response, rotate → ✓ Valid, 390px phone width with no horizontal scroll, zero console errors.
- Final: `docker compose down -v && docker compose up -d` from scratch works; 33/33 tests pass.
