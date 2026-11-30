package com.pehchaan.opportunity.controller;

import com.pehchaan.opportunity.dto.ApplicantResponse;
import com.pehchaan.opportunity.dto.OpportunityResponse;
import com.pehchaan.opportunity.service.OpportunityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class OpportunityController {

    private final OpportunityService service;

    public OpportunityController(OpportunityService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/workers/me/opportunities")
    public List<OpportunityResponse> list(@AuthenticationPrincipal Jwt jwt) {
        return service.listOpen(UUID.fromString(jwt.getSubject()));
    }

    @PostMapping("/api/v1/workers/me/opportunities/{jobId}/apply")
    public ResponseEntity<OpportunityResponse> apply(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID jobId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.apply(UUID.fromString(jwt.getSubject()), jobId));
    }

    @GetMapping("/api/v1/contractors/me/jobs/{jobId}/applications")
    public List<ApplicantResponse> applicants(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID jobId) {
        return service.applicants(UUID.fromString(jwt.getSubject()), jobId);
    }
}
