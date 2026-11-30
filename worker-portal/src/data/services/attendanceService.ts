import { fetchWithAuth } from './apiClient'

export interface AttendanceDto {
  id: string
  attendanceDate: string
  checkIn: string | null
  checkOut: string | null
  hoursWorked: number | null
  status: string
  worksiteName: string | null
  distanceMeters: number | null
  approvedAt: string | null
}

export interface AttendanceListResponse {
  attendance: AttendanceDto[]
}

export const AttendanceService = {
  getMyAttendance: async (): Promise<AttendanceListResponse> => {
    return fetchWithAuth('/workers/me/attendance')
  },
  checkOut: async (attendanceId: string): Promise<{ id: string; checkOut: string; hoursWorked: number }> => {
    return fetchWithAuth(`/workers/me/attendance/${attendanceId}/check-out`, { method: 'POST' })
  }
}
