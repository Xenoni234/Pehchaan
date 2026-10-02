import { fetchWithAuth } from './apiClient';

export interface JobResponse {
  id: string;
  worksiteId: string;
  worksiteName: string;
  title: string;
  description: string;
  employmentType: string;
  wageType: string;
  wageAmount: number;
  status: string;
  startDate: string;
  endDate: string;
}

export interface JobsListResponse {
  jobs: JobResponse[];
}

export interface JobCreateRequest {
  worksiteId: string;
  title: string;
  description?: string;
  employmentType: string;
  wageType: string;
  wageAmount?: number;
  startDate?: string;
  endDate?: string;
}

export interface JobUpdateRequest {
  worksiteId: string;
  title: string;
  description?: string;
  employmentType: string;
  wageType: string;
  wageAmount?: number;
  startDate?: string;
  endDate?: string;
}

export const jobService = {
  getMyJobs: async (): Promise<JobsListResponse> => {
    return fetchWithAuth('/contractors/me/jobs');
  },

  getMyJob: async (jobId: string): Promise<JobResponse> => {
    return fetchWithAuth(`/contractors/me/jobs/${jobId}`);
  },

  createMyJob: async (data: JobCreateRequest): Promise<JobResponse> => {
    return fetchWithAuth('/contractors/me/jobs', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateMyJob: async (jobId: string, data: JobUpdateRequest): Promise<JobResponse> => {
    return fetchWithAuth(`/contractors/me/jobs/${jobId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
};
