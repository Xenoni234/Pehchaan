import { fetchWithAuth } from './apiClient';

export interface ContractorAttendanceResponse {
  id: string;
  employmentId: string;
  workerId: string;
  workerName: string;
  worksiteId: string;
  worksiteName: string;
  jobId: string;
  jobTitle: string;
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked: number;
  status: string;
  distanceMeters: number | null;
  approvedAt: string | null;
  /** VOICE: spoken by the contractor. VOICE_SELF: the worker said they worked (needs approval). */
  markedVia?: string | null;
}

export interface ContractorAttendanceCreateRequest {
  employmentId: string;
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked: number;
  status: string;
}

export interface ContractorAttendanceUpdateRequest {
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked: number;
  status: string;
}

export const contractorAttendanceService = {
  getAttendance: async (employmentId?: string, date?: string): Promise<ContractorAttendanceResponse[]> => {
    const params = new URLSearchParams();
    if (employmentId) params.append('employmentId', employmentId);
    if (date) params.append('date', date);
    
    const queryStr = params.toString();
    const url = `/contractors/me/attendance${queryStr ? `?${queryStr}` : ''}`;
    
    return fetchWithAuth(url);
  },

  createAttendance: async (data: ContractorAttendanceCreateRequest): Promise<ContractorAttendanceResponse> => {
    return fetchWithAuth('/contractors/me/attendance', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  approve: async (attendanceId: string): Promise<{ id: string; approvedAt: string }> => {
    return fetchWithAuth(`/contractors/me/attendance/${attendanceId}/approve`, { method: 'PATCH' });
  },

  updateAttendance: async (attendanceId: string, data: ContractorAttendanceUpdateRequest): Promise<ContractorAttendanceResponse> => {
    return fetchWithAuth(`/contractors/me/attendance/${attendanceId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }
};
