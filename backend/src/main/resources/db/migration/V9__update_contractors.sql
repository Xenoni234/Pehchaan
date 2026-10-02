ALTER TABLE contractors RENAME COLUMN organization_name TO company_name;
ALTER TABLE contractors ADD CONSTRAINT unique_contractor_user_id UNIQUE (user_id);
ALTER TABLE contractors DROP COLUMN contact_person;
ALTER TABLE contractors DROP COLUMN phone;
ALTER TABLE contractors DROP COLUMN email;
ALTER TABLE contractors DROP COLUMN verification_status;
ALTER TABLE contractors DROP COLUMN updated_at;
