import { fetchWithAuth } from './apiClient'

export type WorkerProfileDto = {
  id: string
  pehchaanId: string | null
  name: string
  dob: string
  gender: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  postal: string
  verificationStatus: string
  category: string | null
  emergencyName: string | null
  emergencyPhone: string | null
  emergencyRelationship: string | null
}

export type WorkerProfileUpdateRequest = {
  name: string
  dob: string | null
  gender: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  state: string | null
  postal: string | null
}

export type EmergencyContactRequest = { name: string; phone: string; relationship: string | null }

export const WorkerService = {
  getProfile: (): Promise<WorkerProfileDto> => fetchWithAuth('/workers/me'),
  updateProfile: (data: WorkerProfileUpdateRequest): Promise<WorkerProfileDto> =>
    fetchWithAuth('/workers/me', { method: 'PUT', body: JSON.stringify(data) }),
  updateEmergencyContact: (data: EmergencyContactRequest): Promise<WorkerProfileDto> =>
    fetchWithAuth('/workers/me/emergency-contact', { method: 'PUT', body: JSON.stringify(data) }),
}
