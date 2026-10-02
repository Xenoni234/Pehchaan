import { num } from './dal';

// Daily wage for a site assignment: the employment's agreed wage, else the site's default.
export function employmentWage(employment) {
  return num(employment.wage) ?? num(employment.worksite?.dailyWage) ?? 0;
}
