import { fetchWithAuth } from './apiClient'

export type EmploymentDto = {
  id: string
  projectName: string
  contractorName: string
  location: string
  role: string
  wageAmount: number | null
  wageType: string | null
  startDate: string
  endDate: string | null
  status: string
}

export type EmploymentsListResponse = {
  employments: EmploymentDto[]
}

export const EmploymentService = {
  getMyEmployments: (): Promise<EmploymentsListResponse> => {
    return fetchWithAuth('/workers/me/employments')
  }
}
