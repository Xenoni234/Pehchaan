import { fetchWithAuth } from './apiClient'

export type WorkerProfileDto = {
  id: string
  pehchaanId: string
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

export const WorkerService = {
  getProfile: (): Promise<WorkerProfileDto> => {
    return fetchWithAuth('/workers/me')
  },
  updateProfile: (data: WorkerProfileUpdateRequest): Promise<WorkerProfileDto> => {
    return fetchWithAuth('/workers/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    })
  }
}
