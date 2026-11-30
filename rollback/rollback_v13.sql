-- Reverses V13__final_demo.sql and V12__merge_web_features.sql (backend/src/main/resources/db/migration).
-- Removes every row created after the merge cut-off, then the V12 tables, columns and constraints,
-- leaving the schema and data exactly as they were in V11 (see _backups/.../supabase_public.dump).
--
-- Run:  psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f rollback/rollback_v13.sql
-- Dry run (changes nothing): wrap in BEGIN; ... ROLLBACK; — see ROLLBACK.md.

\set cutoff '2026-10-03 05:03:00+05:30'

BEGIN;

-- 0. V13 (final demo features).
DROP TABLE IF EXISTS job_applications;
ALTER TABLE attendance DROP COLUMN IF EXISTS approved_at, DROP COLUMN IF EXISTS approved_by;
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS chk_bookings_payment_method,
                     DROP COLUMN IF EXISTS payment_method, DROP COLUMN IF EXISTS paid_at;
ALTER TABLE workers DROP COLUMN IF EXISTS emergency_relationship, DROP COLUMN IF EXISTS emergency_phone,
                    DROP COLUMN IF EXISTS emergency_name;
DELETE FROM flyway_schema_history WHERE version = '13';

-- 1. Users created by the merged web app (signups + demo seed) and everything hanging off them.
CREATE TEMP TABLE merge_users ON COMMIT DROP AS
    SELECT id FROM users WHERE created_at >= :'cutoff';
CREATE TEMP TABLE merge_workers ON COMMIT DROP AS
    SELECT id FROM workers WHERE user_id IN (SELECT id FROM merge_users) OR created_at >= :'cutoff';
CREATE TEMP TABLE merge_contractors ON COMMIT DROP AS
    SELECT id FROM contractors WHERE user_id IN (SELECT id FROM merge_users) OR created_at >= :'cutoff';
CREATE TEMP TABLE merge_worksites ON COMMIT DROP AS
    SELECT id FROM worksites
    WHERE created_at IS NOT NULL                       -- pre-merge rows have NULL created_at
       OR contractor_id IN (SELECT id FROM merge_contractors);
CREATE TEMP TABLE merge_employments ON COMMIT DROP AS
    SELECT id FROM employments
    WHERE created_at >= :'cutoff'
       OR worker_id IN (SELECT id FROM merge_workers)
       OR worksite_id IN (SELECT id FROM merge_worksites);

DELETE FROM attendance WHERE created_at >= :'cutoff' OR employment_id IN (SELECT id FROM merge_employments);
DELETE FROM wage_records WHERE created_at >= :'cutoff' OR employment_id IN (SELECT id FROM merge_employments);
DELETE FROM employments WHERE id IN (SELECT id FROM merge_employments);
DELETE FROM jobs WHERE created_at >= :'cutoff' OR worksite_id IN (SELECT id FROM merge_worksites)
                    OR contractor_id IN (SELECT id FROM merge_contractors);
DELETE FROM notifications WHERE created_at >= :'cutoff' OR user_id IN (SELECT id FROM merge_users);
DELETE FROM worker_skills WHERE created_at >= :'cutoff' OR worker_id IN (SELECT id FROM merge_workers);
DELETE FROM worker_schemes WHERE created_at >= :'cutoff' OR worker_id IN (SELECT id FROM merge_workers);
-- Welfare schemes and the skills catalogue added by the demo seed.
DELETE FROM worker_skills WHERE skill_id IN (SELECT id FROM master_skills WHERE created_at >= :'cutoff');
DELETE FROM worker_schemes WHERE scheme_id IN (SELECT id FROM government_schemes WHERE created_at >= :'cutoff');
DELETE FROM master_skills WHERE created_at >= :'cutoff';
DELETE FROM government_schemes WHERE created_at >= :'cutoff';
DELETE FROM documents WHERE worker_id IN (SELECT id FROM merge_workers);

-- 2. Tables added by V12.
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS contract_requests;
DROP TABLE IF EXISTS bookings;

DELETE FROM worksites WHERE id IN (SELECT id FROM merge_worksites);
DELETE FROM workers WHERE id IN (SELECT id FROM merge_workers);
DELETE FROM contractors WHERE id IN (SELECT id FROM merge_contractors);
DROP TABLE IF EXISTS builders;
DELETE FROM users WHERE id IN (SELECT id FROM merge_users);

-- 3. Columns and constraints added by V12.
ALTER TABLE attendance DROP COLUMN IF EXISTS wage_record_id,
                       DROP COLUMN IF EXISTS distance_meters,
                       DROP COLUMN IF EXISTS check_in_lng,
                       DROP COLUMN IF EXISTS check_in_lat;

DROP INDEX IF EXISTS ix_worksites_builder;
ALTER TABLE worksites DROP CONSTRAINT IF EXISTS chk_worksites_progress,
                      DROP COLUMN IF EXISTS created_at,
                      DROP COLUMN IF EXISTS progress_percent,
                      DROP COLUMN IF EXISTS daily_wage,
                      DROP COLUMN IF EXISTS longitude,
                      DROP COLUMN IF EXISTS latitude,
                      DROP COLUMN IF EXISTS builder_id;
ALTER TABLE worksites ALTER COLUMN contractor_id SET NOT NULL;

ALTER TABLE contractors DROP COLUMN IF EXISTS rating_count,
                        DROP COLUMN IF EXISTS rating_avg;

ALTER TABLE workers DROP CONSTRAINT IF EXISTS ux_workers_aadhaar_hash,
                    DROP CONSTRAINT IF EXISTS chk_workers_verification_status,
                    DROP COLUMN IF EXISTS rating_count,
                    DROP COLUMN IF EXISTS rating_avg,
                    DROP COLUMN IF EXISTS is_online,
                    DROP COLUMN IF EXISTS daily_rate,
                    DROP COLUMN IF EXISTS category,
                    DROP COLUMN IF EXISTS aadhaar_last4,
                    DROP COLUMN IF EXISTS aadhaar_hash,
                    DROP COLUMN IF EXISTS verified_at,
                    DROP COLUMN IF EXISTS rejection_reason,
                    DROP COLUMN IF EXISTS verification_status;
ALTER TABLE workers ALTER COLUMN pehchaan_id SET NOT NULL;

DROP INDEX IF EXISTS ux_users_email;
DROP INDEX IF EXISTS ux_users_phone;
ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_role,
                  DROP COLUMN IF EXISTS is_active,
                  DROP COLUMN IF EXISTS longitude,
                  DROP COLUMN IF EXISTS latitude,
                  DROP COLUMN IF EXISTS address,
                  DROP COLUMN IF EXISTS email,
                  DROP COLUMN IF EXISTS phone,
                  DROP COLUMN IF EXISTS name;

-- 4. RLS was off on every table before V12.
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE workers DISABLE ROW LEVEL SECURITY;
ALTER TABLE contractors DISABLE ROW LEVEL SECURITY;
ALTER TABLE worksites DISABLE ROW LEVEL SECURITY;
ALTER TABLE jobs DISABLE ROW LEVEL SECURITY;
ALTER TABLE employments DISABLE ROW LEVEL SECURITY;
ALTER TABLE attendance DISABLE ROW LEVEL SECURITY;
ALTER TABLE wage_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE master_skills DISABLE ROW LEVEL SECURITY;
ALTER TABLE worker_skills DISABLE ROW LEVEL SECURITY;
ALTER TABLE documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE government_schemes DISABLE ROW LEVEL SECURITY;
ALTER TABLE worker_schemes DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE flyway_schema_history DISABLE ROW LEVEL SECURITY;

-- 5. Forget the migration so the original V1–V11 backend starts cleanly.
DELETE FROM flyway_schema_history WHERE version = '12';

COMMIT;
