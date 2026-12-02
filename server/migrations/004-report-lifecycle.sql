ALTER TABLE reports ADD COLUMN IF NOT EXISTS deleted_at TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS deleted_by TEXT REFERENCES users(id);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS archived_at TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS archived_by TEXT REFERENCES users(id);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS operator_intervened BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE reports SET operator_intervened=TRUE WHERE NOT operator_intervened AND NOT EXISTS (SELECT 1 FROM migrations WHERE version=4) AND (assigned IS NOT NULL OR status <> 'Reportado' OR EXISTS (SELECT 1 FROM history h JOIN users u ON u.id=h.user_id WHERE h.report_id=reports.id AND u.role IN ('operador','administrador')) OR EXISTS (SELECT 1 FROM comments c JOIN users u ON u.id=c.user_id WHERE c.report_id=reports.id AND u.role IN ('operador','administrador')));
CREATE OR REPLACE VIEW active_reports AS SELECT * FROM reports WHERE deleted_at IS NULL AND archived_at IS NULL;
CREATE INDEX IF NOT EXISTS reports_lifecycle ON reports(deleted_at,archived_at);
INSERT INTO migrations VALUES(4) ON CONFLICT DO NOTHING;
