import { fetchWithAuth } from './apiClient';

export interface ContractorWageResponse {
  id: string;
  employmentId: string;
  workerId: string;
  workerName: string;
  worksiteId: string;
  worksiteName: string;
  jobId: string;
  jobTitle: string;
  periodStart: string;
  periodEnd: string;
  daysWorked?: number;
  hoursWorked?: number;
  grossAmount: number;
  deductions?: number;
  netAmount: number;
  paymentStatus: string;
  paymentDate?: string;
}

export interface ContractorWageCreateRequest {
  employmentId: string;
  periodStart: string;
  periodEnd: string;
  daysWorked?: number;
  hoursWorked?: number;
  grossAmount: number;
  deductions?: number;
  netAmount: number;
}

export interface ContractorWageUpdateRequest {
  periodStart: string;
  periodEnd: string;
  daysWorked?: number;
  hoursWorked?: number;
  grossAmount: number;
  deductions?: number;
  netAmount: number;
  paymentStatus: string;
  paymentDate?: string;
}

export const contractorWageService = {
  async getWages(employmentId?: string): Promise<ContractorWageResponse[]> {
    const params = new URLSearchParams();
    if (employmentId) {
      params.append('employmentId', employmentId);
    }
    const qs = params.toString();
    return fetchWithAuth(`/api/v1/contractors/me/wages${qs ? '?' + qs : ''}`);
  },

  async getWageById(wageId: string): Promise<ContractorWageResponse> {
    return fetchWithAuth(`/api/v1/contractors/me/wages/${wageId}`);
  },

  async createWage(data: ContractorWageCreateRequest): Promise<ContractorWageResponse> {
    return fetchWithAuth('/api/v1/contractors/me/wages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
  },

  async updateWage(wageId: string, data: ContractorWageUpdateRequest): Promise<ContractorWageResponse> {
    return fetchWithAuth(`/api/v1/contractors/me/wages/${wageId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
  }
};
