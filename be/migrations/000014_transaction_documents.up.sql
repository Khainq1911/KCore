INSERT INTO document_types (id, status, name, code, description)
VALUES ('00000000-0000-0000-0000-000000000001', 'active', 'Transaction receipt', 'transaction_receipt', 'Images attached to transactions')
ON CONFLICT (code) DO NOTHING;

ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_owner_id_fkey;
ALTER TABLE documents ADD CONSTRAINT documents_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES transactions(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_documents_transaction_id ON documents(owner_id);
