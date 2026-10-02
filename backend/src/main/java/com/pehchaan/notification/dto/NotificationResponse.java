package com.pehchaan.notification.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        String type,
        String title,
        String message,
        String priority,
        Boolean isRead,
        String actionUrl,
        OffsetDateTime createdAt
) {
}
