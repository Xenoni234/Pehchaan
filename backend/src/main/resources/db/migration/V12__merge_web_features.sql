-- V12: merge the Pehchaan web app (customers, builders, admin, bookings, ratings, GPS attendance)
-- into the shared schema. Additive only: no existing column is renamed or dropped.
-- Reverse with /rollback/rollback_v12.sql at the repository root.

-- ---------------------------------------------------------------- users
ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE users ADD CONSTRAINT chk_users_role
    CHECK (role IN ('WORKER', 'CONTRACTOR', 'CUSTOMER', 'BUILDER', 'ADMIN'));

UPDATE users u SET name = w.name, phone = w.phone, email = w.email
FROM workers w WHERE w.user_id = u.id AND u.name IS NULL;

UPDATE users u SET name = c.company_name
FROM contractors c WHERE c.user_id = u.id AND u.name IS NULL;

-- Copy login emails from Supabase Auth when running on Supabase.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
        UPDATE users u SET email = a.email FROM auth.users a WHERE a.id = u.id AND u.email IS NULL;
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_phone ON users (phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email ON users (lower(email)) WHERE email IS NOT NULL;

-- ---------------------------------------------------------------- workers
-- Pehchaan IDs are now issued by an admin after the background check.
ALTER TABLE workers ALTER COLUMN pehchaan_id DROP NOT NULL;

ALTER TABLE workers ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING';
ALTER TABLE workers ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS aadhaar_hash VARCHAR(128);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS aadhaar_last4 VARCHAR(4);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS category VARCHAR(50) NOT NULL DEFAULT 'Naka Worker';
ALTER TABLE workers ADD COLUMN IF NOT EXISTS daily_rate NUMERIC(10, 2) NOT NULL DEFAULT 500;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS is_online BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS rating_avg DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE workers ADD CONSTRAINT chk_workers_verification_status
    CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED'));
ALTER TABLE workers ADD CONSTRAINT ux_workers_aadhaar_hash UNIQUE (aadhaar_hash);

-- Workers that existed before the merge already hold a Pehchaan ID.
UPDATE workers SET verification_status = 'VERIFIED', verified_at = CURRENT_TIMESTAMP
WHERE pehchaan_id IS NOT NULL;

-- ---------------------------------------------------------------- contractors / builders
ALTER TABLE contractors ADD COLUMN IF NOT EXISTS rating_avg DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE contractors ADD COLUMN IF NOT EXISTS rating_count INTEGER NOT NULL DEFAULT 0;

CREATE TABLE builders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id),
    company_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------- worksites
-- Builders create a site before a contractor is hired.
ALTER TABLE worksites ALTER COLUMN contractor_id DROP NOT NULL;
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS builder_id UUID REFERENCES users(id);
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS daily_wage NUMERIC(10, 2) NOT NULL DEFAULT 650;
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS progress_percent INTEGER NOT NULL DEFAULT 0;
-- No default for existing rows (stays NULL) so rows created after the merge are identifiable.
ALTER TABLE worksites ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE worksites ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE worksites ADD CONSTRAINT chk_worksites_progress CHECK (progress_percent BETWEEN 0 AND 100);
CREATE INDEX IF NOT EXISTS ix_worksites_builder ON worksites (builder_id);

-- ---------------------------------------------------------------- attendance (GPS self check-in)
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_lat DOUBLE PRECISION;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_lng DOUBLE PRECISION;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS distance_meters INTEGER;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS wage_record_id UUID REFERENCES wage_records(id) ON DELETE SET NULL;

-- ---------------------------------------------------------------- bookings (on-demand jobs)
CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES users(id),
    worker_id UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'REQUESTED',
    category VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    rate NUMERIC(10, 2) NOT NULL,
    cancelled_by UUID REFERENCES users(id),
    accepted_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_bookings_status
        CHECK (status IN ('REQUESTED', 'ACCEPTED', 'DECLINED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_bookings_rate CHECK (rate >= 0)
);
CREATE INDEX ix_bookings_customer_status ON bookings (customer_id, status);
CREATE INDEX ix_bookings_worker_status ON bookings (worker_id, status);

-- ---------------------------------------------------------------- contract requests (builder hires contractor)
CREATE TABLE contract_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    builder_id UUID NOT NULL REFERENCES users(id),
    contractor_id UUID NOT NULL REFERENCES contractors(id),
    worksite_id UUID NOT NULL REFERENCES worksites(id) ON DELETE CASCADE,
    message TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_contract_requests_status CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED'))
);
CREATE INDEX ix_contract_requests_contractor ON contract_requests (contractor_id, status);

-- ---------------------------------------------------------------- reviews
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reviewer_id UUID NOT NULL REFERENCES users(id),
    reviewee_id UUID NOT NULL REFERENCES users(id),
    rating INTEGER NOT NULL,
    comment TEXT,
    booking_id UUID UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    contract_id UUID UNIQUE REFERENCES contract_requests(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_reviews_target CHECK ((booking_id IS NULL) <> (contract_id IS NULL))
);
CREATE INDEX ix_reviews_reviewee ON reviews (reviewee_id);

-- ---------------------------------------------------------------- row level security
-- Every client goes through the Spring API or the Next.js server (both connect as the database
-- owner, which bypasses RLS). Enabling RLS with no policies blocks direct access through the
-- public anon key on Supabase's REST API.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE builders ENABLE ROW LEVEL SECURITY;
ALTER TABLE worksites ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE employments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE wage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE government_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE worker_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE contract_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
-- flyway_schema_history is locked by Flyway while this runs; its RLS is enabled separately
-- (see HOW_TO_OPERATE.md, "one-time database setup").
