const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Every demo account uses this password (OTP login also works in dev mode).
const DEMO_PASSWORD = 'pehchaan123';

function hashAadhaar(aadhaar) {
  return crypto
    .createHmac('sha256', process.env.AADHAAR_SECRET || process.env.SESSION_SECRET || '')
    .update(aadhaar)
    .digest('hex');
}

function daysAgo(n) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - n * 86400000));
  return new Date(`${ymd}T00:00:00.000Z`);
}

const AREAS = {
  Andheri: [19.1197, 72.8468],
  Bandra: [19.0596, 72.8295],
  Powai: [19.1176, 72.906],
  Worli: [19.0176, 72.818],
  Dadar: [19.0178, 72.8478],
  Goregaon: [19.1663, 72.8526],
  Kurla: [19.0726, 72.8845],
  Malad: [19.1874, 72.8484],
  Borivali: [19.2307, 72.8567],
  'Vile Parle': [19.0968, 72.8517],
};

async function main() {
  if (!process.env.SESSION_SECRET) {
    throw new Error('Set SESSION_SECRET in .env before seeding (it is used to hash Aadhaar numbers).');
  }

  console.log('Clearing old data...');
  await prisma.review.deleteMany();
  await prisma.siteAttendance.deleteMany();
  await prisma.payout.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.contractRequest.deleteMany();
  await prisma.siteAssignment.deleteMany();
  await prisma.site.deleteMany();
  await prisma.workerProfile.deleteMany();
  await prisma.contractorProfile.deleteMany();
  await prisma.builderProfile.deleteMany();
  await prisma.otpCode.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  console.log('Seeding Mumbai demo data...');

  // Admin
  await prisma.user.create({
    data: { name: 'Pehchaan Admin', phone: '9999999999', role: 'ADMIN', passwordHash },
  });

  // Builders
  const buildersData = [
    { name: 'Lodha Group', phone: '9000000001' },
    { name: 'Oberoi Realty', phone: '9000000002' },
    { name: 'Godrej Properties', phone: '9000000003' },
    { name: 'Hiranandani Developers', phone: '9000000004' },
    { name: 'Rustomjee Builders', phone: '9000000005' },
  ];
  const builders = [];
  for (const b of buildersData) {
    builders.push(
      await prisma.user.create({
        data: { name: b.name, phone: b.phone, role: 'BUILDER', passwordHash, builderProfile: { create: { companyName: b.name } } },
      })
    );
  }

  // Contractors
  const contractorsData = [
    { name: 'Manish Mehta', phone: '8000000001', company: 'Mehta Enterprises' },
    { name: 'Sanjay Gupta', phone: '8000000002', company: 'Gupta Constructions' },
    { name: 'Vinod Sharma', phone: '8000000003', company: 'Sharma Buildcon' },
    { name: 'Rajesh Chheda', phone: '8000000004', company: 'Chheda Infra' },
    { name: 'Prakash Jain', phone: '8000000005', company: 'Jain Associates' },
  ];
  const contractors = [];
  for (const c of contractorsData) {
    contractors.push(
      await prisma.user.create({
        data: {
          name: c.name,
          phone: c.phone,
          role: 'CONTRACTOR',
          passwordHash,
          contractorProfile: { create: { companyName: c.company } },
        },
        include: { contractorProfile: true },
      })
    );
  }

  // Sites: the first four already have an accepted contractor; the last two are open for hiring.
  const sitesData = [
    { area: 'Andheri', name: 'Andheri Heights Phase 1', builder: 0, contractor: 0, wage: 650, progress: 45 },
    { area: 'Powai', name: 'Powai Lakeside Towers', builder: 3, contractor: 1, wage: 700, progress: 62 },
    { area: 'Worli', name: 'Worli Sea View', builder: 1, contractor: 2, wage: 750, progress: 30 },
    { area: 'Goregaon', name: 'Goregaon Greens', builder: 2, contractor: 3, wage: 600, progress: 78 },
    { area: 'Kurla', name: 'Kurla Central Mall', builder: 0, contractor: null, wage: 650, progress: 5 },
    { area: 'Malad', name: 'Malad Residency', builder: 4, contractor: null, wage: 620, progress: 0 },
  ];
  const sites = [];
  for (const s of sitesData) {
    const [latitude, longitude] = AREAS[s.area];
    const site = await prisma.site.create({
      data: {
        name: s.name,
        location: `${s.area}, Mumbai`,
        latitude,
        longitude,
        dailyWage: s.wage,
        progressPercent: s.progress,
        builderId: builders[s.builder].id,
        contractorId: s.contractor === null ? null : contractors[s.contractor].contractorProfile.id,
      },
    });
    sites.push(site);
    if (s.contractor !== null) {
      await prisma.contractRequest.create({
        data: {
          builderId: builders[s.builder].id,
          contractorId: contractors[s.contractor].contractorProfile.id,
          siteId: site.id,
          status: 'ACCEPTED',
        },
      });
    }
  }
  // A pending hire request so the contractor dashboard has something to act on.
  await prisma.contractRequest.create({
    data: {
      builderId: builders[0].id,
      contractorId: contractors[0].contractorProfile.id,
      siteId: sites[4].id,
      message: 'Need a team of 20 for foundation work starting next week.',
    },
  });

  // Workers: the last two are awaiting admin verification.
  const workersData = [
    { name: 'Ramesh Kumar', phone: '7000000001', category: 'Electrician', rate: 600, area: 'Andheri' },
    { name: 'Suresh Singh', phone: '7000000002', category: 'Plumber', rate: 500, area: 'Bandra' },
    { name: 'Amit Sharma', phone: '7000000003', category: 'Carpenter', rate: 700, area: 'Powai' },
    { name: 'Vijay Naik', phone: '7000000004', category: 'Naka Worker', rate: 400, area: 'Dadar' },
    { name: 'Bablu Yadav', phone: '7000000005', category: 'Mason', rate: 650, area: 'Goregaon' },
    { name: 'Salim Shaikh', phone: '7000000006', category: 'Painter', rate: 550, area: 'Kurla' },
    { name: 'Deepak Gupta', phone: '7000000007', category: 'Plumber', rate: 500, area: 'Vile Parle' },
    { name: 'Prakash Jha', phone: '7000000008', category: 'Electrician', rate: 600, area: 'Worli' },
    { name: 'Raju Verma', phone: '7000000009', category: 'Naka Worker', rate: 450, area: 'Malad', pending: true },
    { name: 'Mukesh Paswan', phone: '7000000010', category: 'Carpenter', rate: 750, area: 'Borivali', pending: true },
  ];
  const workers = [];
  for (let i = 0; i < workersData.length; i++) {
    const w = workersData[i];
    const [lat, lng] = AREAS[w.area];
    const aadhaar = String(234500000000 + i * 7919);
    workers.push(
      await prisma.user.create({
        data: {
          name: w.name,
          phone: w.phone,
          role: 'WORKER',
          passwordHash,
          address: `${w.area}, Mumbai`,
          latitude: lat + 0.004,
          longitude: lng - 0.003,
          workerProfile: {
            create: {
              pehchaanId: w.pending ? null : `PCH-${String(1001 + i)}`,
              verificationStatus: w.pending ? 'PENDING' : 'VERIFIED',
              verifiedAt: w.pending ? null : new Date(),
              aadhaarHash: hashAadhaar(aadhaar),
              aadhaarLast4: aadhaar.slice(-4),
              category: w.category,
              dailyRate: w.rate,
              isOnline: !w.pending,
            },
          },
        },
        include: { workerProfile: true },
      })
    );
  }

  // Site assignments for workers 0–4, with a few past attendance days (unpaid) for the payout demo.
  for (let i = 0; i < 5; i++) {
    const site = sites[i % 4];
    await prisma.siteAssignment.create({ data: { siteId: site.id, workerId: workers[i].workerProfile.id } });
    for (let d = 1; d <= 3; d++) {
      await prisma.siteAttendance.create({
        data: {
          siteId: site.id,
          workerId: workers[i].workerProfile.id,
          date: daysAgo(d),
          checkInLat: site.latitude,
          checkInLng: site.longitude,
          distanceMeters: 40,
        },
      });
    }
  }

  // Customers
  const customersData = [
    { name: 'Anjali Deshmukh', phone: '6000000001', area: 'Andheri' },
    { name: 'Rohan Kadam', phone: '6000000002', area: 'Bandra' },
    { name: 'Priya Patil', phone: '6000000003', area: 'Dadar' },
    { name: 'Vikram Sawant', phone: '6000000004', area: 'Powai' },
    { name: 'Sneha Joshi', phone: '6000000005', area: 'Kurla' },
  ];
  const customers = [];
  for (const c of customersData) {
    const [latitude, longitude] = AREAS[c.area];
    customers.push(
      await prisma.user.create({
        data: {
          name: c.name,
          phone: c.phone,
          role: 'CUSTOMER',
          passwordHash,
          address: `Flat 12, ${c.area}, Mumbai`,
          latitude,
          longitude,
        },
      })
    );
  }

  // Past completed bookings with reviews, so ratings are real averages.
  const pastJobs = [
    { customer: 0, worker: 0, rating: 5, comment: 'Fixed the wiring quickly. Very professional.' },
    { customer: 1, worker: 0, rating: 4, comment: 'Good work, came a little late.' },
    { customer: 2, worker: 1, rating: 5, comment: 'Solved the leakage in an hour.' },
    { customer: 3, worker: 2, rating: 4, comment: 'Neat carpentry work.' },
    { customer: 4, worker: 3, rating: 3, comment: null },
    { customer: 0, worker: 4, rating: 5, comment: 'Excellent masonry.' },
    { customer: 1, worker: 5, rating: 4, comment: 'Clean paint job.' },
    { customer: 2, worker: 7, rating: 5, comment: 'Very knowledgeable electrician.' },
  ];
  for (const job of pastJobs) {
    const worker = workers[job.worker];
    const completedAt = new Date(Date.now() - 2 * 86400000);
    const booking = await prisma.booking.create({
      data: {
        customerId: customers[job.customer].id,
        workerId: worker.id,
        status: 'COMPLETED',
        category: worker.workerProfile.category,
        address: customers[job.customer].address,
        rate: worker.workerProfile.dailyRate,
        acceptedAt: completedAt,
        startedAt: completedAt,
        completedAt,
        createdAt: completedAt,
      },
    });
    await prisma.payout.create({
      data: {
        payeeId: worker.id,
        payerId: customers[job.customer].id,
        bookingId: booking.id,
        amount: booking.rate,
        type: 'BOOKING',
        status: 'PAID',
        paidAt: completedAt,
        createdAt: completedAt,
      },
    });
    await prisma.review.create({
      data: {
        reviewerId: customers[job.customer].id,
        revieweeId: worker.id,
        rating: job.rating,
        comment: job.comment,
        bookingId: booking.id,
      },
    });
  }

  // A builder review for one accepted contract.
  const reviewedContract = await prisma.contractRequest.findFirst({
    where: { siteId: sites[1].id, status: 'ACCEPTED' },
  });
  await prisma.review.create({
    data: {
      reviewerId: builders[3].id,
      revieweeId: contractors[1].id,
      rating: 4,
      comment: 'Reliable team, on schedule.',
      contractId: reviewedContract.id,
    },
  });

  // Recompute rating averages from the reviews.
  const grouped = await prisma.review.groupBy({ by: ['revieweeId'], _avg: { rating: true }, _count: true });
  for (const g of grouped) {
    const data = { ratingAvg: Math.round(g._avg.rating * 10) / 10, ratingCount: g._count };
    await prisma.workerProfile.updateMany({ where: { userId: g.revieweeId }, data });
    await prisma.contractorProfile.updateMany({ where: { userId: g.revieweeId }, data });
  }

  console.log(`Seeded 1 admin, ${builders.length} builders, ${contractors.length} contractors, ${workers.length} workers, ${customers.length} customers.`);
  console.log(`All demo accounts use password: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
