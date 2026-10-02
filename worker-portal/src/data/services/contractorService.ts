import { fetchWithAuth } from './apiClient';

export interface ContractorProfileResponse {
  id: string;
  companyName: string;
  createdAt: string;
}

export interface ContractorProfileUpdateRequest {
  companyName: string;
}

export const contractorService = {
  async getMyProfile(): Promise<ContractorProfileResponse> {
    return fetchWithAuth('/api/v1/contractors/me');
  },

  async updateMyProfile(data: ContractorProfileUpdateRequest): Promise<ContractorProfileResponse> {
    return fetchWithAuth('/api/v1/contractors/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
  }
};
