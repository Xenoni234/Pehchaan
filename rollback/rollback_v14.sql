-- Reverses V14__voice.sql (backend/src/main/resources/db/migration): the voice assistant tables and
-- columns. Workers enrolled by voice stay as ordinary pending workers; only the voice columns go.
-- Wage complaints, consents and voice logs are deleted with their tables.
--
-- Run:  psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f rollback/rollback_v14.sql
-- Dry run (changes nothing): sed 's/^COMMIT;$/ROLLBACK;/' rollback/rollback_v14.sql | psql "$DIRECT_URL" -v ON_ERROR_STOP=1

BEGIN;

DROP TABLE IF EXISTS voice_calls;
DROP TABLE IF EXISTS voice_interactions;
DROP TABLE IF EXISTS voice_consents;
DROP TABLE IF EXISTS wage_complaints;
DROP TABLE IF EXISTS voice_attendance_logs;

ALTER TABLE attendance DROP COLUMN IF EXISTS marked_via, DROP COLUMN IF EXISTS daily_wage;

DROP INDEX IF EXISTS ux_workers_client_ref;
ALTER TABLE workers DROP COLUMN IF EXISTS client_ref,
                    DROP COLUMN IF EXISTS enrolment_channel,
                    DROP COLUMN IF EXISTS enrolled_by,
                    DROP COLUMN IF EXISTS past_sites;

DELETE FROM flyway_schema_history WHERE version = '14';

COMMIT;
