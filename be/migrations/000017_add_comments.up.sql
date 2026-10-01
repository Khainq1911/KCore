CREATE TABLE comments (
    id UUID PRIMARY KEY,
    comment VARCHAR(1000) NOT NULL,
    star SMALLINT NOT NULL CHECK (star BETWEEN 1 AND 5),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_comments_created_by ON comments(created_by);

INSERT INTO document_types (id, status, name, code, description)
VALUES ('00000000-0000-0000-0000-000000000002', 'active', 'Comment image', 'comment_image', 'Images attached to user comments')
ON CONFLICT (code) DO NOTHING;

-- documents.owner_id is polymorphic in the existing schema (transactions and comments).
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_owner_id_fkey;

