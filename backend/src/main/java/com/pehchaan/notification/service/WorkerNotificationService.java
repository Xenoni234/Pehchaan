package com.pehchaan.notification.service;

import com.pehchaan.notification.dto.NotificationListResponse;
import com.pehchaan.notification.dto.NotificationResponse;
import com.pehchaan.notification.repository.NotificationRepository;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerNotificationService {

    private final WorkerRepository workerRepository;
    private final NotificationRepository notificationRepository;

    public WorkerNotificationService(WorkerRepository workerRepository, NotificationRepository notificationRepository) {
        this.workerRepository = workerRepository;
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public NotificationListResponse getMyNotifications(String auth0UserId) {
        UUID userId = UUID.fromString(auth0UserId);

        // Confirm that the user has a Worker profile
        workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        // Query notifications belonging only to that user
        List<NotificationResponse> responses = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(n -> new NotificationResponse(
                        n.getId(),
                        n.getType(),
                        n.getTitle(),
                        n.getMessage(),
                        n.getPriority(),
                        n.getIsRead(),
                        n.getActionUrl(),
                        n.getCreatedAt()
                ))
                .collect(Collectors.toList());

        return new NotificationListResponse(responses);
    }
}
