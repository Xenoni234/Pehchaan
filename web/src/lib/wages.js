import { num } from './dal';

// Daily wage for a site assignment: the employment's agreed wage, else the site's default.
export function employmentWage(employment) {
  return num(employment.wage) ?? num(employment.worksite?.dailyWage) ?? 0;
}

// Wage for one attendance day: the wage recorded that day (attendance marked by voice records
// the wage the contractor said), else the assignment's daily wage.
export function attendanceWage(attendance) {
  return num(attendance.dailyWage) ?? employmentWage(attendance.employment);
}
