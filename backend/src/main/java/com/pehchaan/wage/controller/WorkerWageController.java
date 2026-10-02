package com.pehchaan.wage.controller;

import com.pehchaan.wage.dto.WageRecordListResponse;
import com.pehchaan.wage.service.WorkerWageService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workers/me/wages")
public class WorkerWageController {

    private final WorkerWageService workerWageService;

    public WorkerWageController(WorkerWageService workerWageService) {
        this.workerWageService = workerWageService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<WageRecordListResponse> getMyWages(@AuthenticationPrincipal Jwt jwt) {
        String auth0UserId = jwt.getSubject();
        WageRecordListResponse response = workerWageService.getMyWages(auth0UserId);
        return ResponseEntity.ok(response);
    }
}
