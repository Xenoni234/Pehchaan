CREATE TABLE wage_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employment_id UUID NOT NULL REFERENCES employments(id),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    days_worked INTEGER,
    hours_worked DECIMAL(5,2),
    gross_amount DECIMAL(10,2) NOT NULL,
    deductions DECIMAL(10,2) DEFAULT 0.00,
    net_amount DECIMAL(10,2) NOT NULL,
    payment_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    payment_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_period_order CHECK (period_start <= period_end),
    CONSTRAINT chk_days_worked CHECK (days_worked >= 0),
    CONSTRAINT chk_hours_worked CHECK (hours_worked >= 0),
    CONSTRAINT chk_amounts CHECK (gross_amount >= 0 AND deductions >= 0 AND net_amount >= 0),
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('PENDING', 'PROCESSING', 'PAID', 'FAILED'))
);
