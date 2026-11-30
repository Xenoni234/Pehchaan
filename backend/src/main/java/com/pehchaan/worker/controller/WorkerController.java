package com.pehchaan.worker.controller;

import com.pehchaan.worker.dto.WorkerProfileDto;
import com.pehchaan.worker.service.WorkerService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;
import com.pehchaan.worker.dto.WorkerProfileUpdateRequest;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workers")
public class WorkerController {

    private final WorkerService workerService;

    public WorkerController(WorkerService workerService) {
        this.workerService = workerService;
    }

    @GetMapping("/me")
    public WorkerProfileDto getMe(@AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return workerService.getWorkerProfile(userId);
    }

    @PutMapping("/me/emergency-contact")
    public WorkerProfileDto updateEmergencyContact(@AuthenticationPrincipal Jwt jwt,
                                                   @Valid @RequestBody com.pehchaan.worker.dto.EmergencyContactRequest request) {
        return workerService.updateEmergencyContact(java.util.UUID.fromString(jwt.getSubject()), request);
    }

    @PutMapping("/me")
    public WorkerProfileDto updateMe(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody WorkerProfileUpdateRequest request) {
        UUID userId = UUID.fromString(jwt.getSubject());
        return workerService.updateWorkerProfile(userId, request);
    }
}
