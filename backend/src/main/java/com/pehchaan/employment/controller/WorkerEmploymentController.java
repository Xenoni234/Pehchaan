package com.pehchaan.employment.controller;

import com.pehchaan.employment.dto.EmploymentsListResponse;
import com.pehchaan.employment.service.WorkerEmploymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workers/me/employments")
public class WorkerEmploymentController {

    private final WorkerEmploymentService workerEmploymentService;

    public WorkerEmploymentController(WorkerEmploymentService workerEmploymentService) {
        this.workerEmploymentService = workerEmploymentService;
    }

    @GetMapping
    public ResponseEntity<EmploymentsListResponse> getMyEmployments(@AuthenticationPrincipal Jwt jwt) {
        String auth0UserId = jwt.getSubject();
        EmploymentsListResponse response = workerEmploymentService.getMyEmployments(auth0UserId);
        return ResponseEntity.ok(response);
    }
}
