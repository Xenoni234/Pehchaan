// Calendar day in India, as a UTC-midnight Date suitable for a Postgres DATE column.
export function todayInIndia() {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  return new Date(`${ymd}T00:00:00.000Z`);
}
