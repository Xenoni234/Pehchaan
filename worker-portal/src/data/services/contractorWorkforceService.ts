import { fetchWithAuth } from './apiClient';

export interface WorkforceResponse {
  employmentId: string;
  workerId: string;
  workerName: string;
  workerPhone: string;
  worksiteId: string;
  worksiteName: string;
  jobId: string;
  jobTitle: string;
  status: string;
  startDate: string;
  endDate?: string;
  wage: number;
}

export interface WorkforceListResponse {
  workforce: WorkforceResponse[];
}

export interface AvailableWorkerResponse {
  id: string;
  fullName: string;
  phoneNumber: string;
  skills: string[];
}

export interface AssignedWorkerProfileResponse {
  workerId: string;
  pehchaanId: string;
  name: string;
  phone: string;
  gender: string;
  city: string;
  state: string;
}

export interface WorkerAssignmentRequest {
  workerId: string;
  startDate: string;
  wage?: number;
}

export interface EndEmploymentRequest {
  endDate: string;
}

export const contractorWorkforceService = {
  getWorkforce: async (): Promise<WorkforceListResponse> => {
    return fetchWithAuth('/contractors/me/workforce');
  },

  getEmployment: async (employmentId: string): Promise<WorkforceResponse> => {
    return fetchWithAuth(`/contractors/me/workforce/${employmentId}`);
  },

  getAssignedWorkerProfile: async (employmentId: string): Promise<AssignedWorkerProfileResponse> => {
    return fetchWithAuth(`/contractors/me/workforce/${employmentId}/worker`);
  },

  assignWorker: async (jobId: string, data: WorkerAssignmentRequest): Promise<WorkforceResponse> => {
    return fetchWithAuth(`/contractors/me/jobs/${jobId}/workers`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  endEmployment: async (employmentId: string, data: EndEmploymentRequest): Promise<WorkforceResponse> => {
    return fetchWithAuth(`/contractors/me/workforce/${employmentId}/end`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  searchAvailableWorkers: async (query?: string): Promise<AvailableWorkerResponse[]> => {
    const queryParams = query ? `?query=${encodeURIComponent(query)}` : '';
    return fetchWithAuth(`/contractors/me/workers/search${queryParams}`);
  }
};
