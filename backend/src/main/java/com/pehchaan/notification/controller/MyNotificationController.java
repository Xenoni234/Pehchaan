package com.pehchaan.notification.controller;

import com.pehchaan.notification.dto.NotificationListResponse;
import com.pehchaan.notification.dto.NotificationResponse;
import com.pehchaan.notification.entity.Notification;
import com.pehchaan.notification.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.UUID;

/** Notification bell for any signed-in role (workers and contractors). */
@RestController
@RequestMapping("/api/v1/me/notifications")
public class MyNotificationController {

    private final NotificationRepository notificationRepository;

    public MyNotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public NotificationListResponse list(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return new NotificationListResponse(notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().limit(50).map(MyNotificationController::toResponse).toList());
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public NotificationResponse markRead(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        Notification n = notificationRepository.findByIdAndUserId(id, UUID.fromString(jwt.getSubject()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        n.setIsRead(true);
        return toResponse(notificationRepository.save(n));
    }

    @PostMapping("/read-all")
    @Transactional
    public ResponseEntity<Map<String, Integer>> markAllRead(@AuthenticationPrincipal Jwt jwt) {
        int updated = notificationRepository.markAllRead(UUID.fromString(jwt.getSubject()));
        return ResponseEntity.ok(Map.of("updated", updated));
    }

    private static NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getMessage(), n.getPriority(),
                n.getIsRead(), n.getActionUrl(), n.getCreatedAt());
    }
}
