import pkg from 'pg';
const { Client } = pkg;

const connectionString = process.env.DATABASE_URL; // was a hard-coded URL with password (redacted during merge)
if (!connectionString) { console.error("Set DATABASE_URL"); process.exit(1); }

const client = new Client({
  connectionString,
});

async function run() {
  await client.connect();

  const accounts = [
    { id: 'c6599602-13d0-46c1-b25c-27d10f687fcf', role: 'WORKER', name: 'Worker A' },
    { id: '837b271e-2534-4d6b-ac35-829139249959', role: 'WORKER', name: 'Worker B' },
    { id: '74f84140-aa74-4260-a2c2-4688f97d00be', role: 'CONTRACTOR', companyName: 'Contractor A Corp' },
    { id: '857983a9-90f0-400b-bfb6-4b9894b3977b', role: 'CONTRACTOR', companyName: 'Contractor B Corp' }
  ];

  for (const acc of accounts) {
    // Check if user exists
    const res = await client.query('SELECT id FROM users WHERE id = $1', [acc.id]);
    if (res.rows.length === 0) {
      console.log(`Inserting user ${acc.id}`);
      await client.query(`INSERT INTO users (id, role) VALUES ($1, $2)`, [
        acc.id, acc.role
      ]);
    }

    if (acc.role === 'WORKER') {
      const wRes = await client.query('SELECT id FROM workers WHERE user_id = $1', [acc.id]);
      if (wRes.rows.length === 0) {
        console.log(`Inserting worker ${acc.id}`);
        await client.query(`INSERT INTO workers (user_id, pehchaan_id, name, dob, gender, phone, email, address, city, state, postal) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`, [
          acc.id, 'P-' + Math.floor(Math.random() * 100000), acc.name, '1990-01-01', 'MALE', '+91' + Math.floor(1000000000 + Math.random() * 9000000000), acc.name.replace(' ', '').toLowerCase() + '@test.com', 'Test Address', 'City', 'State', '123456'
        ]);
      }
    } else {
      const cRes = await client.query('SELECT id FROM contractors WHERE user_id = $1', [acc.id]);
      if (cRes.rows.length === 0) {
        console.log(`Inserting contractor ${acc.id}`);
        await client.query(`INSERT INTO contractors (user_id, company_name) VALUES ($1, $2)`, [
          acc.id, acc.companyName
        ]);
      }
    }
  }

  // Also notify postgrest to reload schema cache for good measure
  await client.query(`NOTIFY pgrst, 'reload schema'`);
  
  await client.end();
  console.log("Done");
}

run().catch(console.error);
