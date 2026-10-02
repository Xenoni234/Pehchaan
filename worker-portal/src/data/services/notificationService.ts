import { fetchWithAuth } from './apiClient';

export interface NotificationResponse {
  id: string;
  type: string;
  title: string;
  message: string;
  priority: string;
  isRead: boolean;
  actionUrl: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  notifications: NotificationResponse[];
}

export const notificationService = {
  async getMyNotifications(): Promise<NotificationListResponse> {
    return fetchWithAuth('/api/v1/workers/me/notifications');
  }
};
