-- Money is BIGINT minor units (100 = 1.00 credit). Balances can never go negative.

CREATE TABLE users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username       text NOT NULL UNIQUE CHECK (username = lower(username)),
  password_hash  text NOT NULL,
  role           text NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  last_faucet_at timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wallets (
  user_id    uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  balance    bigint NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Append-only. The unique key makes every credit idempotent: a spin can be paid at most once.
CREATE TABLE ledger_entries (
  id            bigserial PRIMARY KEY,
  user_id       uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind          text NOT NULL CHECK (kind IN ('signup_bonus', 'faucet', 'bet', 'win')),
  amount        bigint NOT NULL CHECK (amount <> 0),
  balance_after bigint NOT NULL CHECK (balance_after >= 0),
  ref_type      text NOT NULL,
  ref_id        text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (kind, ref_type, ref_id)
);
CREATE INDEX ledger_entries_user_idx ON ledger_entries (user_id, id DESC);

-- Single-row table: the CHECK on the boolean primary key allows exactly one row.
CREATE TABLE settings (
  id         boolean PRIMARY KEY DEFAULT true CHECK (id),
  enabled    boolean NOT NULL DEFAULT true,
  min_bet    bigint NOT NULL CHECK (min_bet > 0),
  max_bet    bigint NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (max_bet >= min_bet)
);

-- Commit/reveal: the player sees sha256(server_seed) before spinning; rotating reveals it.
CREATE TABLE slot_seeds (
  id               bigserial PRIMARY KEY,
  user_id          uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  server_seed      text NOT NULL,
  server_seed_hash text NOT NULL,
  client_seed      text NOT NULL,
  nonce            integer NOT NULL DEFAULT 0 CHECK (nonce >= 0),
  active           boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  revealed_at      timestamptz
);
CREATE UNIQUE INDEX slot_seeds_single_active ON slot_seeds (user_id) WHERE active;

CREATE TABLE spins (
  id               bigserial PRIMARY KEY,
  user_id          uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  seed_id          bigint NOT NULL REFERENCES slot_seeds (id) ON DELETE CASCADE,
  nonce            integer NOT NULL,
  amount           bigint NOT NULL CHECK (amount > 0),
  stops            integer[] NOT NULL CHECK (cardinality(stops) = 3),
  wins             jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_multiplier numeric(10, 2) NOT NULL CHECK (total_multiplier >= 0),
  payout           bigint NOT NULL CHECK (payout >= 0),
  model_version    text NOT NULL, -- old spins stay verifiable if the model ever changes
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (seed_id, nonce)
);
CREATE INDEX spins_user_idx ON spins (user_id, id DESC);
CREATE INDEX spins_payout_idx ON spins (payout DESC) WHERE payout > 0;
