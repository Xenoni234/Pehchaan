// Calendar day in India, as a UTC-midnight Date suitable for a Postgres DATE column.
export function todayInIndia() {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return new Date(`${ymd}T00:00:00.000Z`);
}

// The instant India's current day started (IST midnight).
export function startOfTodayInIndia() {
  return new Date(todayInIndia().getTime() - 5.5 * 60 * 60 * 1000);
}
