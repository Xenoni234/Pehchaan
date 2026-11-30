import { fetchWithAuth } from './apiClient'

export interface Opportunity {
  jobId: string
  title: string
  description: string | null
  contractorName: string
  worksiteName: string | null
  location: string | null
  latitude: number | null
  longitude: number | null
  wageAmount: number | null
  wageType: string | null
  employmentType: string | null
  startDate: string | null
  applied: boolean
}

export interface Applicant {
  applicationId: string
  workerId: string
  workerName: string
  pehchaanId: string | null
  phone: string | null
  category: string | null
  status: string
  appliedAt: string
}

export const opportunityService = {
  list: (): Promise<Opportunity[]> => fetchWithAuth('/workers/me/opportunities'),
  apply: (jobId: string): Promise<Opportunity> => fetchWithAuth(`/workers/me/opportunities/${jobId}/apply`, { method: 'POST' }),
  applicants: (jobId: string): Promise<Applicant[]> => fetchWithAuth(`/contractors/me/jobs/${jobId}/applications`),
}
