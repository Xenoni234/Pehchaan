import { fetchWithAuth } from './apiClient';

export interface WorksiteResponse {
  id: string;
  name: string;
  city: string;
  state: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  dailyWage: number | null;
}

export interface WorksitesListResponse {
  worksites: WorksiteResponse[];
}

export interface WorksiteCreateRequest {
  name: string;
  city: string;
  state: string;
  latitude?: number | null;
  longitude?: number | null;
  dailyWage?: number | null;
}

export interface WorksiteUpdateRequest {
  name: string;
  city: string;
  state: string;
  latitude?: number | null;
  longitude?: number | null;
  dailyWage?: number | null;
}

export const worksiteService = {
  getMyWorksites: async (): Promise<WorksitesListResponse> => {
    return fetchWithAuth('/contractors/me/worksites');
  },

  getMyWorksite: async (worksiteId: string): Promise<WorksiteResponse> => {
    return fetchWithAuth(`/contractors/me/worksites/${worksiteId}`);
  },

  createMyWorksite: async (data: WorksiteCreateRequest): Promise<WorksiteResponse> => {
    return fetchWithAuth('/contractors/me/worksites', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateMyWorksite: async (worksiteId: string, data: WorksiteUpdateRequest): Promise<WorksiteResponse> => {
    return fetchWithAuth(`/contractors/me/worksites/${worksiteId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
};
