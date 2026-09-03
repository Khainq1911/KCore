-- =============================================================
-- Migration 000008 DOWN: Revert all schema v2 changes
-- =============================================================

-- ─────────────────────────────────────────────────────────────
-- 13. Drop goal_transactions
-- ─────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS goal_transactions;

-- ─────────────────────────────────────────────────────────────
-- 12. Drop goals
-- ─────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS goals;

-- ─────────────────────────────────────────────────────────────
-- 11. budgets — remove currency, is_recurring, deleted_at
-- ─────────────────────────────────────────────────────────────
ALTER TABLE budgets
    DROP COLUMN IF EXISTS currency,
    DROP COLUMN IF EXISTS is_recurring,
    DROP COLUMN IF EXISTS deleted_at;

-- ─────────────────────────────────────────────────────────────
-- 10. transactions — remove new columns, drop constraints,
--                    revert status values
-- ─────────────────────────────────────────────────────────────
ALTER TABLE transactions
    DROP CONSTRAINT IF EXISTS chk_transactions_status,
    DROP CONSTRAINT IF EXISTS chk_transactions_type;

UPDATE transactions SET status = 'active'   WHERE status = 'completed';
UPDATE transactions SET status = 'inactive' WHERE status = 'cancelled';
-- Note: 'pending' and 'reversed' rows cannot be automatically reverted;
-- they will be left with their current value (no longer constrained).

ALTER TABLE transactions
    DROP COLUMN IF EXISTS account_id,
    DROP COLUMN IF EXISTS card_id,
    DROP COLUMN IF EXISTS currency,
    DROP COLUMN IF EXISTS transaction_date,
    DROP COLUMN IF EXISTS deleted_at;

-- ─────────────────────────────────────────────────────────────
-- 9. cards — revert credit_limit to NUMERIC, drop CHECK constraints
-- ─────────────────────────────────────────────────────────────
ALTER TABLE cards
    DROP CONSTRAINT IF EXISTS chk_cards_card_type,
    DROP CONSTRAINT IF EXISTS chk_cards_card_network;

ALTER TABLE cards
    ALTER COLUMN credit_limit TYPE NUMERIC(18,2) USING credit_limit::NUMERIC;

-- ─────────────────────────────────────────────────────────────
-- 8. accounts — revert current_balance to NUMERIC, drop CHECK constraint
-- ─────────────────────────────────────────────────────────────
ALTER TABLE accounts
    DROP CONSTRAINT IF EXISTS chk_accounts_account_type;

ALTER TABLE accounts
    ALTER COLUMN current_balance TYPE NUMERIC(18,2) USING current_balance::NUMERIC;

-- ─────────────────────────────────────────────────────────────
-- 6. categories — drop deleted_at, drop CHECK, revert type to nullable
-- ─────────────────────────────────────────────────────────────
ALTER TABLE categories
    DROP CONSTRAINT IF EXISTS chk_categories_type,
    ALTER COLUMN type DROP NOT NULL,
    DROP COLUMN IF EXISTS deleted_at;

-- ─────────────────────────────────────────────────────────────
-- 5. group_invitations — drop invited_role, drop constraints, drop index
-- ─────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS idx_group_invitations_pending_unique;

ALTER TABLE group_invitations
    DROP CONSTRAINT IF EXISTS chk_group_invitations_invited_role,
    DROP CONSTRAINT IF EXISTS chk_group_invitations_status,
    DROP COLUMN IF EXISTS invited_role;

-- ─────────────────────────────────────────────────────────────
-- 4. group_members — drop CHECK constraints
-- ─────────────────────────────────────────────────────────────
ALTER TABLE group_members
    DROP CONSTRAINT IF EXISTS chk_group_members_role,
    DROP CONSTRAINT IF EXISTS chk_group_members_status;

-- ─────────────────────────────────────────────────────────────
-- 3. groups — remove deleted_at & balance
-- ─────────────────────────────────────────────────────────────
ALTER TABLE groups
    DROP COLUMN IF EXISTS balance,
    DROP COLUMN IF EXISTS deleted_at;

-- ─────────────────────────────────────────────────────────────
-- 2. role_permissions — drop reverse-lookup index
-- ─────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS idx_role_permissions_permission_role;

-- ─────────────────────────────────────────────────────────────
-- 1. user_roles — drop reverse-lookup index
-- ─────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS idx_user_roles_role_user;
