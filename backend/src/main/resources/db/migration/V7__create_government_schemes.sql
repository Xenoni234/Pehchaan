CREATE TABLE government_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    short_description TEXT,
    provider VARCHAR(150),
    category VARCHAR(100),
    official_url TEXT,
    eligibility_summary TEXT,
    benefits_summary TEXT,
    application_method VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_government_scheme_status
        CHECK (status IN ('ACTIVE', 'INACTIVE'))
);

CREATE TABLE worker_schemes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    worker_id UUID NOT NULL REFERENCES workers(id),
    scheme_id UUID NOT NULL REFERENCES government_schemes(id),

    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',

    submitted_at TIMESTAMP WITH TIME ZONE,
    last_updated_at TIMESTAMP WITH TIME ZONE,
    remarks TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(worker_id, scheme_id),

    CONSTRAINT chk_worker_scheme_status
        CHECK (
            status IN (
                'DRAFT',
                'SUBMITTED',
                'UNDER_REVIEW',
                'ACTION_REQUIRED',
                'APPROVED',
                'REJECTED',
                'COMPLETED'
            )
        )
);
