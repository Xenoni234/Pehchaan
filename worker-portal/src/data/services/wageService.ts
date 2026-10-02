import { fetchWithAuth } from './apiClient';

export interface WageRecord {
  id: string;
  contractorName: string;
  worksiteName: string;
  jobTitle: string;
  periodStart: string;
  periodEnd: string;
  daysWorked: number;
  hoursWorked: number;
  grossAmount: number;
  deductions: number;
  netAmount: number;
  paymentStatus: string;
  paymentDate: string | null;
}

export interface WageRecordListResponse {
  wages: WageRecord[];
}

export const wageService = {
  async getMyWages(): Promise<WageRecordListResponse> {
    return fetchWithAuth('/api/v1/workers/me/wages');
  }
};
