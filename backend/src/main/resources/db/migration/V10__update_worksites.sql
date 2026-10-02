ALTER TABLE worksites DROP COLUMN description;
ALTER TABLE worksites DROP COLUMN address;
ALTER TABLE worksites DROP COLUMN created_at;
ALTER TABLE worksites DROP COLUMN updated_at;
ALTER TABLE worksites ALTER COLUMN status SET DEFAULT 'ACTIVE';
