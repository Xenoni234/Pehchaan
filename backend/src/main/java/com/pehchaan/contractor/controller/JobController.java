package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.JobCreateRequest;
import com.pehchaan.contractor.dto.JobResponse;
import com.pehchaan.contractor.dto.JobUpdateRequest;
import com.pehchaan.contractor.dto.JobsListResponse;
import com.pehchaan.contractor.service.JobService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me/jobs")
@PreAuthorize("hasRole('CONTRACTOR')")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    private UUID getUserId(JwtAuthenticationToken principal) {
        return UUID.fromString(principal.getToken().getSubject());
    }

    @GetMapping
    public ResponseEntity<JobsListResponse> getMyJobs(JwtAuthenticationToken principal) {
        return ResponseEntity.ok(jobService.getMyJobs(getUserId(principal)));
    }

    @GetMapping("/{jobId}")
    public ResponseEntity<JobResponse> getMyJob(
            JwtAuthenticationToken principal,
            @PathVariable UUID jobId) {
        return ResponseEntity.ok(jobService.getMyJob(getUserId(principal), jobId));
    }

    @PostMapping
    public ResponseEntity<JobResponse> createMyJob(
            JwtAuthenticationToken principal,
            @Valid @RequestBody JobCreateRequest request) {
        return ResponseEntity.ok(jobService.createMyJob(getUserId(principal), request));
    }

    @PutMapping("/{jobId}")
    public ResponseEntity<JobResponse> updateMyJob(
            JwtAuthenticationToken principal,
            @PathVariable UUID jobId,
            @Valid @RequestBody JobUpdateRequest request) {
        return ResponseEntity.ok(jobService.updateMyJob(getUserId(principal), jobId, request));
    }
}
