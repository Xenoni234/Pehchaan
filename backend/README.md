# Pehchaan Backend

Phase 3 Backend Foundation.

## Provisioning for Local Development

To test the vertical slice, a Supabase user must have corresponding entries in the application database.

### 1. Create a User in Supabase Auth
Sign up or create a user in your local/remote Supabase instance. Note the `UUID` of the user.

### 2. Provision Database Records
Connect to the local PostgreSQL database and insert the user and worker records manually using the Supabase UUID:

```sql
INSERT INTO users (id, role) VALUES ('<SUPABASE_USER_UUID>', 'WORKER');

INSERT INTO workers (user_id, pehchaan_id, name, dob, gender, phone, email, address, city, state, postal)
VALUES (
    '<SUPABASE_USER_UUID>', 
    'PEH-MH-7K29Q4', 
    'Ramesh Kumar', 
    '1988-06-15', 
    'MALE', 
    '9876544829', 
    'ramesh.kumar@example.com', 
    '24, Ganesh Nagar, Hinjewadi', 
    'Pune', 
    'Maharashtra', 
    '411057'
);
```

This guarantees the `JWT.sub` from Supabase matches the `users.id` and `workers.user_id` without exposing raw database exceptions on un-provisioned requests.
