-- V14: voice assistant (Hindi, Marathi, Bhojpuri; web and phone call). Additive only;
-- reverse with /rollback/rollback_v14.sql.
--
-- Privacy: no audio is stored anywhere. Speech is transcribed in memory and discarded; only the
-- transcript and the structured record made from it are kept.

-- ---------------------------------------------------------------- workers enrolled by voice
ALTER TABLE workers ADD COLUMN IF NOT EXISTS past_sites TEXT;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS enrolled_by UUID REFERENCES users(id);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS enrolment_channel VARCHAR(20);
-- Idempotency key from the device, so an offline save that syncs twice creates one worker.
ALTER TABLE workers ADD COLUMN IF NOT EXISTS client_ref VARCHAR(64);
CREATE UNIQUE INDEX IF NOT EXISTS ux_workers_client_ref ON workers (client_ref) WHERE client_ref IS NOT NULL;

-- ---------------------------------------------------------------- attendance by voice
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS daily_wage NUMERIC(10, 2);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS marked_via VARCHAR(20);

-- One row per attendance sheet spoken by a contractor: the head count and wage they said, and
-- which workers were matched by name.
CREATE TABLE voice_attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contractor_id UUID NOT NULL REFERENCES contractors(id),
    worksite_id UUID NOT NULL REFERENCES worksites(id),
    attendance_date DATE NOT NULL,
    worker_count INTEGER NOT NULL CHECK (worker_count BETWEEN 0 AND 1000),
    daily_wage NUMERIC(10, 2) NOT NULL CHECK (daily_wage >= 0),
    employment_ids UUID[] NOT NULL DEFAULT '{}',
    transcript TEXT,
    language VARCHAR(10),
    client_ref VARCHAR(64) UNIQUE,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX ix_voice_attendance_logs_site ON voice_attendance_logs (worksite_id, attendance_date);

-- ---------------------------------------------------------------- wage complaints
CREATE TABLE wage_complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference VARCHAR(20) NOT NULL UNIQUE,
    worker_id UUID NOT NULL REFERENCES workers(id),
    employment_id UUID REFERENCES employments(id),
    contractor_id UUID REFERENCES contractors(id),
    amount NUMERIC(10, 2) CHECK (amount IS NULL OR amount >= 0),
    pending_days INTEGER CHECK (pending_days IS NULL OR pending_days >= 0),
    transcript TEXT NOT NULL,
    language VARCHAR(10),
    channel VARCHAR(20) NOT NULL DEFAULT 'WEB',
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    client_ref VARCHAR(64) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_wage_complaints_status CHECK (status IN ('OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED')),
    CONSTRAINT chk_wage_complaints_channel CHECK (channel IN ('WEB', 'PHONE', 'VOICE_NOTE'))
);
CREATE INDEX ix_wage_complaints_worker ON wage_complaints (worker_id, created_at DESC);
CREATE INDEX ix_wage_complaints_contractor ON wage_complaints (contractor_id, status);

-- ---------------------------------------------------------------- consent and audit
-- Spoken consent given before the first recording (per language and channel).
CREATE TABLE voice_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    phone VARCHAR(20),
    language VARCHAR(10) NOT NULL,
    channel VARCHAR(20) NOT NULL,
    consent_version VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_voice_consents_who CHECK (user_id IS NOT NULL OR phone IS NOT NULL)
);
CREATE INDEX ix_voice_consents_user ON voice_consents (user_id);

-- What was said and what was saved from it, for every voice action that changed a record.
CREATE TABLE voice_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    phone VARCHAR(20),
    channel VARCHAR(20) NOT NULL,
    language VARCHAR(10),
    intent VARCHAR(30) NOT NULL,
    transcript TEXT,
    record JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX ix_voice_interactions_user ON voice_interactions (user_id, created_at DESC);

-- State of a phone call to the IVR (feature phones), keyed by the telephony provider's call id.
CREATE TABLE voice_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    call_id VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    language VARCHAR(10),
    state JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Same model as every other table: no direct client access; the apps connect as the owner.
ALTER TABLE voice_attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE wage_complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_calls ENABLE ROW LEVEL SECURITY;
