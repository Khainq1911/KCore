ALTER TABLE transactions DROP CONSTRAINT IF EXISTS chk_transactions_type;

ALTER TABLE transactions
    ADD CONSTRAINT chk_transactions_type
        CHECK (type IN ('income', 'expense', 'transfer', 'refund', 'group_deposit', 'goal_deposit', 'adjustment'));
