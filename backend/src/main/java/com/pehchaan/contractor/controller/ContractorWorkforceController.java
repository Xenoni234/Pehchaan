package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.*;
import com.pehchaan.contractor.service.ContractorWorkforceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me")
@PreAuthorize("hasRole('CONTRACTOR')")
public class ContractorWorkforceController {

    private final ContractorWorkforceService workforceService;

    public ContractorWorkforceController(ContractorWorkforceService workforceService) {
        this.workforceService = workforceService;
    }

    private UUID getUserId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    @GetMapping("/workforce")
    public WorkforceListResponse getWorkforce(@AuthenticationPrincipal Jwt jwt) {
        return workforceService.getWorkforce(getUserId(jwt));
    }
    
    @GetMapping("/available-workers")
    public AvailableWorkersListResponse getAvailableWorkers(@AuthenticationPrincipal Jwt jwt) {
        return workforceService.getAvailableWorkers(getUserId(jwt));
    }

    @GetMapping("/workforce/{employmentId}")
    public WorkforceResponse getEmployment(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID employmentId) {
        return workforceService.getEmployment(getUserId(jwt), employmentId);
    }

    @GetMapping("/workforce/{employmentId}/worker")
    public AssignedWorkerProfileResponse getAssignedWorkerProfile(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID employmentId) {
        return workforceService.getAssignedWorkerProfile(getUserId(jwt), employmentId);
    }

    @PostMapping("/jobs/{jobId}/workers")
    @ResponseStatus(HttpStatus.CREATED)
    public WorkforceResponse assignWorker(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID jobId,
            @Valid @RequestBody WorkerAssignmentRequest request) {
        return workforceService.assignWorker(getUserId(jwt), jobId, request);
    }

    @PutMapping("/workforce/{employmentId}/end")
    public WorkforceResponse endEmployment(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID employmentId,
            @Valid @RequestBody EndEmploymentRequest request) {
        return workforceService.endEmployment(getUserId(jwt), employmentId, request);
    }
}
