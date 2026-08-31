CREATE TABLE budgets (
    id UUID PRIMARY KEY,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(50) NOT NULL,
    icon VARCHAR(20),
    owner_type VARCHAR(20) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    description TEXT,
    amount_limit BIGINT NOT NULL,
    period_type VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    scope_type VARCHAR(20) NOT NULL,
    alert_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    alert_threshold SMALLINT NOT NULL DEFAULT 80,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_budgets_user_code ON budgets (owner_type, user_id, code) WHERE owner_type = 'user';
CREATE UNIQUE INDEX idx_budgets_group_code ON budgets (owner_type, group_id, code) WHERE owner_type = 'group';

CREATE TABLE category_budgets (
    budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (budget_id, category_id)
);
