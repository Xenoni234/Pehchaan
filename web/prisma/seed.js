// Demo data for the shared Supabase database. Safe to run repeatedly:
// it NEVER deletes anything and only creates what is missing.
// Every demo login uses an @pehchaan-demo.example.com email, so rollback/delete_demo_auth_users.mjs
// can remove them cleanly.
const crypto = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'pehchaan123';
const DOMAIN = 'pehchaan-demo.example.com';

for (const key of ['NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'AADHAAR_SECRET']) {
  if (!process.env[key]) throw new Error(`Set ${key} in web/.env before seeding`);
}
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const hashAadhaar = (a) => crypto.createHmac('sha256', process.env.AADHAAR_SECRET).update(a).digest('hex');
const daysAgo = (n) => {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - n * 86400000));
  return new Date(`${ymd}T00:00:00.000Z`);
};

const AREAS = {
  Andheri: [19.1197, 72.8468],
  Bandra: [19.0596, 72.8295],
  Powai: [19.1176, 72.906],
  Worli: [19.0176, 72.818],
  Dadar: [19.0178, 72.8478],
  Goregaon: [19.1663, 72.8526],
  Kurla: [19.0726, 72.8845],
  Malad: [19.1874, 72.8484],
};

async function allAuthUsers() {
  const users = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 200) return users;
  }
}

/** Ensures an auth user + `users` row exist; returns the users row. */
async function ensureAccount(existing, { email, name, phone, role, address, area }) {
  let authUser = existing.find((u) => u.email === email);
  if (!authUser) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      app_metadata: { role },
      user_metadata: { name },
    });
    if (error) throw new Error(`${email}: ${error.message}`);
    authUser = data.user;
  }
  const [latitude, longitude] = area ? AREAS[area] : [null, null];
  return prisma.user.upsert({
    where: { id: authUser.id },
    create: { id: authUser.id, role, name, email, phone, address, latitude, longitude },
    update: {},
  });
}

async function main() {
  const existing = await allAuthUsers();

  // 1. Teammate's pre-existing accounts: copy their role into app_metadata so web + portal routing work.
  const legacy = await prisma.user.findMany({ where: { email: { not: { endsWith: `@${DOMAIN}` } } } });
  for (const u of legacy) {
    const authUser = existing.find((a) => a.id === u.id);
    if (authUser && authUser.app_metadata?.role !== u.role) {
      await admin.auth.admin.updateUserById(u.id, { app_metadata: { ...authUser.app_metadata, role: u.role } });
      console.log(`Set app_metadata.role=${u.role} on ${authUser.email}`);
    }
  }

  // 2. Demo accounts.
  const e = (local) => `${local}@${DOMAIN}`;
  await ensureAccount(existing, { email: e('admin'), name: 'Pehchaan Admin', phone: '9999999999', role: 'ADMIN' });

  const builders = [];
  for (const [i, b] of [
    ['lodha', 'Lodha Group'],
    ['oberoi', 'Oberoi Realty'],
    ['godrej', 'Godrej Properties'],
  ].entries()) {
    const u = await ensureAccount(existing, { email: e(`${b[0]}.builder`), name: b[1], phone: `900000000${i + 1}`, role: 'BUILDER' });
    await prisma.builder.upsert({ where: { userId: u.id }, create: { userId: u.id, companyName: b[1] }, update: {} });
    builders.push(u);
  }

  const contractors = [];
  for (const [i, c] of [
    ['manish', 'Manish Mehta', 'Mehta Enterprises'],
    ['sanjay', 'Sanjay Gupta', 'Gupta Constructions'],
    ['vinod', 'Vinod Sharma', 'Sharma Buildcon'],
  ].entries()) {
    const u = await ensureAccount(existing, { email: e(`${c[0]}.contractor`), name: c[1], phone: `800000000${i + 1}`, role: 'CONTRACTOR' });
    const profile = await prisma.contractor.upsert({ where: { userId: u.id }, create: { userId: u.id, companyName: c[2] }, update: {} });
    contractors.push({ user: u, profile });
  }

  const workersData = [
    ['ramesh', 'Ramesh Kumar', 'Electrician', 600, 'Andheri'],
    ['suresh', 'Suresh Singh', 'Plumber', 500, 'Bandra'],
    ['amit', 'Amit Sharma', 'Carpenter', 700, 'Powai'],
    ['vijay', 'Vijay Naik', 'Naka Worker', 400, 'Dadar'],
    ['bablu', 'Bablu Yadav', 'Mason', 650, 'Goregaon'],
    ['salim', 'Salim Shaikh', 'Painter', 550, 'Kurla'],
    ['raju', 'Raju Verma', 'Naka Worker', 450, 'Malad', true],
    ['mukesh', 'Mukesh Paswan', 'Carpenter', 750, 'Andheri', true],
  ];
  const workers = [];
  for (const [i, [local, name, category, rate, area, pending]] of workersData.entries()) {
    const phone = `70000000${String(i + 1).padStart(2, '0')}`;
    const u = await ensureAccount(existing, {
      email: e(`${local}.worker`), name, phone, role: 'WORKER', address: `${area}, Mumbai`, area,
    });
    // Nudge workers off the exact area centre so they don't overlap customers on the map.
    await prisma.user.update({ where: { id: u.id }, data: { latitude: AREAS[area][0] + 0.004, longitude: AREAS[area][1] - 0.003 } });
    const aadhaar = String(234500000000 + i * 7919);
    const profile = await prisma.worker.upsert({
      where: { userId: u.id },
      create: {
        userId: u.id,
        name,
        phone,
        email: u.email,
        address: `${area}, Mumbai`,
        city: 'Mumbai',
        state: 'Maharashtra',
        pehchaanId: pending ? null : `PEH-MH-DEMO${String(i + 1).padStart(2, '0')}`,
        verificationStatus: pending ? 'PENDING' : 'VERIFIED',
        verifiedAt: pending ? null : new Date(),
        aadhaarHash: hashAadhaar(aadhaar),
        aadhaarLast4: aadhaar.slice(-4),
        category,
        dailyRate: rate,
        isOnline: !pending,
      },
      update: {},
    });
    workers.push({ user: u, profile });
  }

  const customers = [];
  for (const [i, [local, name, area]] of [
    ['anjali', 'Anjali Deshmukh', 'Andheri'],
    ['rohan', 'Rohan Kadam', 'Bandra'],
    ['priya', 'Priya Patil', 'Dadar'],
  ].entries()) {
    customers.push(
      await ensureAccount(existing, {
        email: e(`${local}.customer`), name, phone: `600000000${i + 1}`, role: 'CUSTOMER', address: `Flat 12, ${area}, Mumbai`, area,
      })
    );
  }

  // 3. Welfare schemes and the skills catalogue (shown in the worker portal). Matched by name.
  await seedSchemesAndSkills(workers);

  // 3b. Open site jobs for the portal's Opportunities page (matched by title + site).
  await seedOpenJobs(contractors);

  // 4. Sites, contracts, assignments, attendance, bookings and reviews — only on first run.
  if (await prisma.worksite.count({ where: { builderId: builders[0].id } })) {
    console.log('Demo sites already exist — skipping site and booking data.');
    return;
  }

  const sitesData = [
    { builder: 0, contractor: 0, name: 'Andheri Heights Phase 1', area: 'Andheri', wage: 650, progress: 45 },
    { builder: 1, contractor: 1, name: 'Powai Lakeside Towers', area: 'Powai', wage: 700, progress: 62 },
    { builder: 2, contractor: 2, name: 'Worli Sea View', area: 'Worli', wage: 750, progress: 30 },
    { builder: 0, contractor: null, name: 'Kurla Central Mall', area: 'Kurla', wage: 650, progress: 5 },
  ];
  const sites = [];
  for (const s of sitesData) {
    const [latitude, longitude] = AREAS[s.area];
    const site = await prisma.worksite.create({
      data: {
        name: s.name, city: `${s.area}, Mumbai`, state: 'Maharashtra', latitude, longitude,
        dailyWage: s.wage, progressPercent: s.progress, status: 'ACTIVE',
        builderId: builders[s.builder].id,
        contractorId: s.contractor === null ? null : contractors[s.contractor].profile.id,
      },
    });
    sites.push({ ...s, site });
    if (s.contractor !== null) {
      await prisma.contractRequest.create({
        data: { builderId: builders[s.builder].id, contractorId: contractors[s.contractor].profile.id, worksiteId: site.id, status: 'ACCEPTED' },
      });
    }
  }
  await prisma.contractRequest.create({
    data: {
      builderId: builders[0].id, contractorId: contractors[0].profile.id, worksiteId: sites[3].site.id,
      message: 'Need a team of 20 for foundation work starting next week.',
    },
  });

  // Workers 0–3 are employed on the three contracted sites, with 3 unpaid attendance days each.
  for (let i = 0; i < 4; i++) {
    const s = sites[i % 3];
    const employment = await prisma.employment.create({
      data: {
        workerId: workers[i].profile.id,
        contractorId: contractors[s.contractor].profile.id,
        worksiteId: s.site.id,
        roleTitle: workers[i].profile.category,
        startDate: daysAgo(10),
        employmentStatus: 'ACTIVE',
        verificationStatus: 'VERIFIED',
        wage: s.wage,
      },
    });
    for (let d = 1; d <= 3; d++) {
      await prisma.attendance.create({
        data: {
          employmentId: employment.id, attendanceDate: daysAgo(d), checkIn: daysAgo(d), status: 'PRESENT',
          checkInLat: s.site.latitude, checkInLng: s.site.longitude, distanceMeters: 40,
        },
      });
    }
  }

  // Completed bookings with reviews, so ratings are real averages.
  const pastJobs = [
    [0, 0, 5, 'Fixed the wiring quickly. Very professional.'],
    [1, 0, 4, 'Good work, came a little late.'],
    [2, 1, 5, 'Solved the leakage in an hour.'],
    [0, 2, 4, 'Neat carpentry work.'],
    [1, 4, 5, 'Excellent masonry.'],
    [2, 5, 4, null],
  ];
  for (const [c, w, rating, comment] of pastJobs) {
    const when = new Date(Date.now() - 2 * 86400000);
    const booking = await prisma.booking.create({
      data: {
        customerId: customers[c].id, workerId: workers[w].user.id, status: 'COMPLETED',
        category: workers[w].profile.category, address: customers[c].address, rate: workers[w].profile.dailyRate,
        acceptedAt: when, startedAt: when, completedAt: when, createdAt: when,
      },
    });
    await prisma.review.create({
      data: { reviewerId: customers[c].id, revieweeId: workers[w].user.id, rating, comment, bookingId: booking.id },
    });
  }
  const accepted = await prisma.contractRequest.findFirst({ where: { worksiteId: sites[1].site.id } });
  await prisma.review.create({
    data: { reviewerId: builders[1].id, revieweeId: contractors[1].user.id, rating: 4, comment: 'Reliable team, on schedule.', contractId: accepted.id },
  });

  // Recompute rating averages from the reviews.
  const grouped = await prisma.review.groupBy({ by: ['revieweeId'], _avg: { rating: true }, _count: true });
  for (const g of grouped) {
    const data = { ratingAvg: Math.round(g._avg.rating * 10) / 10, ratingCount: g._count };
    await prisma.worker.updateMany({ where: { userId: g.revieweeId }, data });
    await prisma.contractor.updateMany({ where: { userId: g.revieweeId }, data });
  }

  console.log('Demo data created.');
}

async function seedOpenJobs(contractors) {
  const openings = [
    { contractor: 0, site: 'Andheri Heights Phase 1', title: 'Electrician — wiring crew', type: 'DAILY', wage: 700, description: 'Concealed wiring for floors 6–9. Own tools preferred.' },
    { contractor: 0, site: 'Kurla Central Mall', title: 'Mason — foundation work', type: 'CONTRACT', wage: 750, description: '3-month foundation and block-work contract. Safety kit provided.' },
    { contractor: 1, site: 'Powai Lakeside Towers', title: 'Painter — interior finishing', type: 'DAILY', wage: 600, description: 'Putty, primer and two coats on finished flats.' },
  ];
  for (const o of openings) {
    const contractor = contractors[o.contractor].profile;
    const site = await prisma.worksite.findFirst({ where: { name: o.site } });
    if (!site) continue;
    const exists = await prisma.job.findFirst({ where: { worksiteId: site.id, title: o.title } });
    if (exists) continue;
    await prisma.job.create({
      data: {
        contractorId: site.contractorId || contractor.id,
        worksiteId: site.id,
        title: o.title,
        description: o.description,
        employmentType: o.type,
        wageType: 'DAILY',
        wageAmount: o.wage,
        status: 'OPEN',
        startDate: daysAgo(-3),
      },
    });
  }
}

const SCHEMES = [
  {
    name: 'e-Shram Registration',
    shortDescription: 'National database of unorganised workers. Registered workers get an e-Shram card with a Universal Account Number (UAN).',
    provider: 'Ministry of Labour & Employment',
    category: 'REGISTRATION',
    officialUrl: 'https://eshram.gov.in',
    eligibilitySummary: 'Unorganised workers aged 16–59 who are not EPFO/ESIC members and do not pay income tax.',
    benefitsSummary: 'e-Shram card and UAN; a single gateway to social-security schemes for unorganised workers.',
    applicationMethod: 'ONLINE',
  },
  {
    name: 'PM Shram Yogi Maan-dhan (PM-SYM)',
    shortDescription: 'Voluntary, contributory pension scheme for unorganised workers.',
    provider: 'Ministry of Labour & Employment',
    category: 'PENSION',
    officialUrl: 'https://maandhan.in',
    eligibilitySummary: 'Unorganised workers aged 18–40 with monthly income up to ₹15,000.',
    benefitsSummary: 'Assured pension of ₹3,000 per month after age 60; the government matches your monthly contribution.',
    applicationMethod: 'ONLINE',
  },
  {
    name: 'PM Suraksha Bima Yojana (PMSBY)',
    shortDescription: 'Low-cost accident insurance, renewed every year through your bank account.',
    provider: 'Department of Financial Services',
    category: 'INSURANCE',
    officialUrl: 'https://jansuraksha.gov.in',
    eligibilitySummary: 'Anyone aged 18–70 with a savings bank account.',
    benefitsSummary: '₹2 lakh cover for accidental death or full disability, ₹1 lakh for partial disability, for ₹20 a year.',
    applicationMethod: 'BANK',
  },
  {
    name: 'PM Jeevan Jyoti Bima Yojana (PMJJBY)',
    shortDescription: 'Affordable life insurance, renewed every year through your bank account.',
    provider: 'Department of Financial Services',
    category: 'INSURANCE',
    officialUrl: 'https://jansuraksha.gov.in',
    eligibilitySummary: 'Anyone aged 18–50 with a savings bank account.',
    benefitsSummary: '₹2 lakh life cover for death due to any cause, for ₹436 a year.',
    applicationMethod: 'BANK',
  },
  {
    name: 'Ayushman Bharat PM-JAY',
    shortDescription: 'Cashless health cover for hospital treatment at empanelled hospitals.',
    provider: 'National Health Authority',
    category: 'HEALTH',
    officialUrl: 'https://pmjay.gov.in',
    eligibilitySummary: 'Families identified as eligible under the scheme; check your eligibility on the official website.',
    benefitsSummary: 'Health cover of up to ₹5 lakh per family per year for secondary and tertiary care.',
    applicationMethod: 'ONLINE',
  },
  {
    name: 'Maharashtra BOCW Welfare Board Registration',
    shortDescription: 'Registration with the Building and Other Construction Workers Welfare Board, Maharashtra.',
    provider: 'Government of Maharashtra',
    category: 'WELFARE',
    officialUrl: 'https://mahabocw.in',
    eligibilitySummary: 'Construction workers aged 18–60 who worked at least 90 days in the last 12 months.',
    benefitsSummary: 'Access to the board\'s education, health, housing and safety-kit assistance for registered workers and their families.',
    applicationMethod: 'ONLINE',
  },
];

const SKILLS = [
  ['Electrical wiring', 'Electrician', 'Domestic and site wiring, fittings and fault finding'],
  ['Plumbing', 'Plumber', 'Pipe fitting, sanitary installation and leak repair'],
  ['Carpentry', 'Carpenter', 'Shuttering, door and window frames, furniture'],
  ['Masonry', 'Mason', 'Brickwork, block work and plastering'],
  ['Painting', 'Painter', 'Surface preparation, interior and exterior painting'],
  ['Bar bending', 'Naka Worker', 'Cutting, bending and tying reinforcement steel'],
  ['Tiling', 'Mason', 'Floor and wall tiling'],
  ['Site safety', 'General', 'Safe working at height and use of protective equipment'],
];

async function seedSchemesAndSkills(workers) {
  for (const scheme of SCHEMES) {
    const existing = await prisma.governmentScheme.findFirst({ where: { name: scheme.name } });
    if (!existing) await prisma.governmentScheme.create({ data: { ...scheme, status: 'ACTIVE' } });
  }

  const skillIds = {};
  for (const [name, category, description] of SKILLS) {
    const skill = await prisma.masterSkill.upsert({
      where: { name },
      create: { name, category, description, status: 'ACTIVE' },
      update: {},
    });
    skillIds[name] = skill.id;
  }

  // Verified workers get their trade skill plus site safety; pending workers' skills await verification.
  const tradeSkill = { Electrician: 'Electrical wiring', Plumber: 'Plumbing', Carpenter: 'Carpentry', Mason: 'Masonry', Painter: 'Painting', 'Naka Worker': 'Bar bending' };
  const levels = ['EXPERT', 'ADVANCED', 'INTERMEDIATE'];
  for (const [i, { profile }] of workers.entries()) {
    const verified = profile.verificationStatus === 'VERIFIED';
    const entries = [[tradeSkill[profile.category], levels[i % 3]], ['Site safety', 'INTERMEDIATE']];
    for (const [skillName, level] of entries) {
      await prisma.workerSkill.upsert({
        where: { workerId_skillId: { workerId: profile.id, skillId: skillIds[skillName] } },
        create: {
          workerId: profile.id,
          skillId: skillIds[skillName],
          proficiencyLevel: level,
          verificationStatus: verified ? 'VERIFIED' : 'PENDING',
          verifiedAt: verified ? new Date() : null,
        },
        update: {},
      });
    }
  }

  // One application in progress so the portal shows a real status.
  const pmsym = await prisma.governmentScheme.findFirst({ where: { name: SCHEMES[1].name } });
  await prisma.workerScheme.upsert({
    where: { workerId_schemeId: { workerId: workers[0].profile.id, schemeId: pmsym.id } },
    create: { workerId: workers[0].profile.id, schemeId: pmsym.id, status: 'UNDER_REVIEW', submittedAt: new Date(), lastUpdatedAt: new Date() },
    update: {},
  });
}

main()
  .then(() => console.log(`Done. Demo logins: <name>.<role>@${DOMAIN} / ${DEMO_PASSWORD}`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
