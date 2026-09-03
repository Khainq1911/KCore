-- =============================================================
-- Migration 000008: Schema v2 — apply all v2 DBML changes
-- =============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. user_roles — reverse-lookup index (role_id, user_id)
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_user_roles_role_user ON user_roles (role_id, user_id);

-- ─────────────────────────────────────────────────────────────
-- 2. role_permissions — reverse-lookup index (permission_id, role_id)
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_role ON role_permissions (permission_id, role_id);

-- ─────────────────────────────────────────────────────────────
-- 3. groups — soft-delete column & balance column
-- ─────────────────────────────────────────────────────────────
ALTER TABLE groups
    ADD COLUMN IF NOT EXISTS balance BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- ─────────────────────────────────────────────────────────────
-- 4. group_members — add CHECK constraints for role & status enums
--    (columns already exist as VARCHAR; we add constraints in place)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE group_members
    ADD CONSTRAINT chk_group_members_role
        CHECK (role IN ('owner', 'admin', 'member')),
    ADD CONSTRAINT chk_group_members_status
        CHECK (status IN ('active', 'left', 'blocked'));

-- ─────────────────────────────────────────────────────────────
-- 5. group_invitations — add invited_role column + CHECK constraints
--    + partial unique index to prevent duplicate pending invites
-- ─────────────────────────────────────────────────────────────
ALTER TABLE group_invitations
    ADD COLUMN IF NOT EXISTS invited_role VARCHAR(20) NOT NULL DEFAULT 'member',
    ADD CONSTRAINT chk_group_invitations_invited_role
        CHECK (invited_role IN ('owner', 'admin', 'member')),
    ADD CONSTRAINT chk_group_invitations_status
        CHECK (status IN ('pending', 'accepted', 'rejected', 'expired', 'cancelled'));

-- Partial unique index: only one pending invite per (group, user)
CREATE UNIQUE INDEX IF NOT EXISTS idx_group_invitations_pending_unique
    ON group_invitations (group_id, invited_user_id)
    WHERE status = 'pending';

-- ─────────────────────────────────────────────────────────────
-- 6. categories — make type NOT NULL + soft-delete column
--    (type column already exists as nullable VARCHAR from migration 004)
-- ─────────────────────────────────────────────────────────────

-- Backfill any NULL types before enforcing NOT NULL
UPDATE categories SET type = 'expense' WHERE type IS NULL;

ALTER TABLE categories
    ALTER COLUMN type SET NOT NULL,
    ADD CONSTRAINT chk_categories_type
        CHECK (type IN ('income', 'expense')),
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- ─────────────────────────────────────────────────────────────
-- 7. institutions — updated_at already present from migration 007 (no-op)
-- ─────────────────────────────────────────────────────────────

-- ─────────────────────────────────────────────────────────────
-- 8. accounts — NUMERIC -> BIGINT for current_balance;
--              add CHECK constraint for account_type enum
-- ─────────────────────────────────────────────────────────────
ALTER TABLE accounts
    ALTER COLUMN current_balance TYPE BIGINT USING (current_balance::BIGINT),
    ADD CONSTRAINT chk_accounts_account_type
        CHECK (account_type IN ('checking', 'savings', 'e_wallet', 'cash', 'investment'));

-- ─────────────────────────────────────────────────────────────
-- 9. cards — NUMERIC -> BIGINT for credit_limit;
--            add CHECK constraints for card_type & card_network
-- ─────────────────────────────────────────────────────────────
ALTER TABLE cards
    ALTER COLUMN credit_limit TYPE BIGINT USING (COALESCE(credit_limit, 0)::BIGINT),
    ADD CONSTRAINT chk_cards_card_type
        CHECK (card_type IN ('debit', 'credit', 'prepaid')),
    ADD CONSTRAINT chk_cards_card_network
        CHECK (card_network IN ('visa', 'mastercard', 'jcb', 'napas', 'amex'));

-- ─────────────────────────────────────────────────────────────
-- 10. transactions — add account_id, card_id, currency,
--                    transaction_date, deleted_at;
--                    migrate status values to the new lifecycle enum
-- ─────────────────────────────────────────────────────────────

-- Add new columns
ALTER TABLE transactions
    ALTER COLUMN category_id DROP NOT NULL,
    ADD COLUMN IF NOT EXISTS account_id       UUID          REFERENCES accounts(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS card_id          UUID          REFERENCES cards(id)    ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS currency         VARCHAR(3)    NOT NULL DEFAULT 'VND',
    ADD COLUMN IF NOT EXISTS transaction_date DATE          NOT NULL DEFAULT CURRENT_DATE,
    ADD COLUMN IF NOT EXISTS deleted_at       TIMESTAMP WITH TIME ZONE;

-- Migrate existing status values: old 'active' -> 'completed', old 'inactive' -> 'cancelled'
UPDATE transactions SET status = 'completed' WHERE status = 'active';
UPDATE transactions SET status = 'cancelled' WHERE status = 'inactive';

-- Enforce the new transaction_status enum and transaction_type enum
ALTER TABLE transactions
    ADD CONSTRAINT chk_transactions_status
        CHECK (status IN ('pending', 'completed', 'cancelled', 'reversed')),
    ADD CONSTRAINT chk_transactions_type
        CHECK (type IN ('income', 'expense', 'transfer', 'refund', 'group_deposit', 'goal_deposit', 'adjustment'));

-- ─────────────────────────────────────────────────────────────
-- 11. budgets — add currency, is_recurring, deleted_at
-- ─────────────────────────────────────────────────────────────
ALTER TABLE budgets
    ADD COLUMN IF NOT EXISTS currency     VARCHAR(3) NOT NULL DEFAULT 'VND',
    ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN    NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS deleted_at   TIMESTAMP WITH TIME ZONE;

-- ─────────────────────────────────────────────────────────────
-- 12. goals — new table (owner_type pattern, same as budgets/transactions)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goals (
    id             UUID        PRIMARY KEY,
    owner_type     VARCHAR(20) NOT NULL,
    user_id        UUID        REFERENCES users(id)  ON DELETE CASCADE,
    group_id       UUID        REFERENCES groups(id) ON DELETE CASCADE,
    code           VARCHAR(20) NOT NULL,
    name           VARCHAR(50) NOT NULL,
    icon           VARCHAR(20),
    color          VARCHAR(20),
    status         VARCHAR(20) NOT NULL DEFAULT 'active',
    description    TEXT,
    target_amount  BIGINT      NOT NULL,
    current_amount BIGINT      NOT NULL DEFAULT 0,
    currency       VARCHAR(3)  NOT NULL DEFAULT 'VND',
    start_date     DATE        NOT NULL,
    end_date       DATE        NOT NULL,
    completed_at   TIMESTAMP WITH TIME ZONE,
    cancelled_at   TIMESTAMP WITH TIME ZONE,
    deleted_at     TIMESTAMP WITH TIME ZONE,
    created_by     UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    updated_by     UUID        REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_goals_owner_type
        CHECK (owner_type IN ('user', 'group')),
    CONSTRAINT chk_goals_owner_xor
        CHECK (
            (owner_type = 'user'  AND user_id  IS NOT NULL AND group_id IS NULL) OR
            (owner_type = 'group' AND group_id IS NOT NULL AND user_id  IS NULL)
        ),
    CONSTRAINT chk_goals_status
        CHECK (status IN ('active', 'inactive'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_goals_user_code
    ON goals (owner_type, user_id, code)
    WHERE owner_type = 'user';

CREATE UNIQUE INDEX IF NOT EXISTS idx_goals_group_code
    ON goals (owner_type, group_id, code)
    WHERE owner_type = 'group';

-- ─────────────────────────────────────────────────────────────
-- 13. goal_transactions — new table (immutable ledger for deposits/withdrawals)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goal_transactions (
    id               UUID        PRIMARY KEY,
    goal_id          UUID        NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    type             VARCHAR(20) NOT NULL,
    amount           BIGINT      NOT NULL,
    balance_after    BIGINT      NOT NULL,
    transaction_date DATE        NOT NULL DEFAULT CURRENT_DATE,
    note             VARCHAR(255),
    created_by       UUID        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at       TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_goal_transactions_type
        CHECK (type IN ('deposit', 'withdraw')),
    CONSTRAINT chk_goal_transactions_amount_positive
        CHECK (amount > 0)
);

CREATE INDEX IF NOT EXISTS idx_goal_transactions_goal_id
    ON goal_transactions (goal_id);
