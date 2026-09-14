ALTER TABLE jobs ADD COLUMN IF NOT EXISTS alert_sent_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_jobs_due_alerts
    ON jobs (end_time)
    WHERE alert_enable = true AND alert_sent_at IS NULL;
