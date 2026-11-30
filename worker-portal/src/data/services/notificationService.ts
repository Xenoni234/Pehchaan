import { fetchWithAuth } from './apiClient'

export interface NotificationResponse {
  id: string
  type: string
  title: string
  message: string
  priority: 'NORMAL' | 'HIGH' | 'URGENT' | string
  isRead: boolean
  actionUrl: string | null
  createdAt: string
}

export interface NotificationListResponse {
  notifications: NotificationResponse[]
}

// Works for any role (worker or contractor): /api/v1/me/notifications.
export const notificationService = {
  async getMyNotifications(): Promise<NotificationListResponse> {
    return fetchWithAuth('/me/notifications')
  },
  async markRead(id: string): Promise<NotificationResponse> {
    return fetchWithAuth(`/me/notifications/${id}/read`, { method: 'PATCH' })
  },
  async markAllRead(): Promise<{ updated: number }> {
    return fetchWithAuth('/me/notifications/read-all', { method: 'POST' })
  },
}
