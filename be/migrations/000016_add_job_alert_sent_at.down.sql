DROP INDEX IF EXISTS idx_jobs_due_alerts;
ALTER TABLE jobs DROP COLUMN IF EXISTS alert_sent_at;
