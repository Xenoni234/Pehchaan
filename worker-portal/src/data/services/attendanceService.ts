import { fetchWithAuth } from './apiClient'

export interface AttendanceDto {
  id: string
  attendanceDate: string
  checkIn: string | null
  checkOut: string | null
  hoursWorked: number | null
  status: string
}

export interface AttendanceListResponse {
  attendance: AttendanceDto[]
}

export const AttendanceService = {
  getMyAttendance: async (): Promise<AttendanceListResponse> => {
    return fetchWithAuth('/api/v1/workers/me/attendance')
  }
}
