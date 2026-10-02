package com.pehchaan.notification.controller;

import com.pehchaan.notification.dto.NotificationListResponse;
import com.pehchaan.notification.service.WorkerNotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workers/me/notifications")
public class WorkerNotificationController {

    private final WorkerNotificationService workerNotificationService;

    public WorkerNotificationController(WorkerNotificationService workerNotificationService) {
        this.workerNotificationService = workerNotificationService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<NotificationListResponse> getMyNotifications(@AuthenticationPrincipal Jwt jwt) {
        String userId = jwt.getSubject();
        NotificationListResponse response = workerNotificationService.getMyNotifications(userId);
        return ResponseEntity.ok(response);
    }
}
