-- V13: features for the final demo. Additive only; reverse with /rollback/rollback_v13.sql.

-- Worker emergency contact (portal "Complete your profile").
ALTER TABLE workers ADD COLUMN IF NOT EXISTS emergency_name VARCHAR(255);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS emergency_phone VARCHAR(20);
ALTER TABLE workers ADD COLUMN IF NOT EXISTS emergency_relationship VARCHAR(50);

-- Customer marks an on-demand job as paid (cash / UPI) after completion.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20);
ALTER TABLE bookings ADD CONSTRAINT chk_bookings_payment_method
    CHECK (payment_method IS NULL OR payment_method IN ('CASH', 'UPI'));

-- Contractor approval of workers' GPS self check-ins.
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;

-- Workers applying to contractors' open jobs (portal "Opportunities").
CREATE TABLE job_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    worker_id UUID NOT NULL REFERENCES workers(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'APPLIED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (job_id, worker_id),
    CONSTRAINT chk_job_applications_status CHECK (status IN ('APPLIED', 'HIRED', 'REJECTED'))
);
CREATE INDEX ix_job_applications_job ON job_applications (job_id);
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
