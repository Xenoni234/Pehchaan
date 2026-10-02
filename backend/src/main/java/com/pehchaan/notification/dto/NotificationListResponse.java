package com.pehchaan.notification.dto;

import java.util.List;

public record NotificationListResponse(
        List<NotificationResponse> notifications
) {
}
