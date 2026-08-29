CREATE TABLE transactions (
    id UUID PRIMARY KEY,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    description TEXT,
    name VARCHAR(50) NOT NULL,
    owner_type VARCHAR(20) NOT NULL,
    code VARCHAR(20) NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id UUID REFERENCES groups(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    amount BIGINT NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX idx_transactions_user_code ON transactions (owner_type, user_id, code) WHERE owner_type = 'user';
CREATE UNIQUE INDEX idx_transactions_group_code ON transactions (owner_type, group_id, code) WHERE owner_type = 'group';
