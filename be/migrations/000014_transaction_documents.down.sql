DROP INDEX IF EXISTS idx_documents_transaction_id;
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_owner_id_fkey;
ALTER TABLE documents ADD CONSTRAINT documents_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE;
DELETE FROM document_types WHERE id = '00000000-0000-0000-0000-000000000001';
