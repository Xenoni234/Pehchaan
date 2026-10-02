import { fetchWithAuth } from './apiClient';

export interface WorkerSchemeResponse {
  id: string;
  schemeId: string;
  name: string;
  shortDescription: string;
  provider: string;
  category: string;
  officialUrl: string | null;
  eligibilitySummary: string;
  benefitsSummary: string;
  applicationMethod: string;
  schemeStatus: string;
  workerStatus: string;
  submittedAt: string | null;
  lastUpdatedAt: string | null;
  remarks: string | null;
}

export interface WorkerSchemeListResponse {
  schemes: WorkerSchemeResponse[];
}

export const schemeService = {
  async getMySchemes(): Promise<WorkerSchemeListResponse> {
    return fetchWithAuth('/api/v1/workers/me/schemes');
  },
  async applyForScheme(schemeId: string): Promise<WorkerSchemeResponse> {
    return fetchWithAuth(`/api/v1/workers/me/schemes/${schemeId}/apply`, {
      method: 'POST'
    });
  }
};
