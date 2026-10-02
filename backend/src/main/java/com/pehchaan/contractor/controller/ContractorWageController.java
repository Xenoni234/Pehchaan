package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.ContractorWageCreateRequest;
import com.pehchaan.contractor.dto.ContractorWageResponse;
import com.pehchaan.contractor.dto.ContractorWageUpdateRequest;
import com.pehchaan.contractor.service.ContractorWageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me/wages")
@PreAuthorize("hasRole('CONTRACTOR')")
public class ContractorWageController {

    private final ContractorWageService contractorWageService;

    public ContractorWageController(ContractorWageService contractorWageService) {
        this.contractorWageService = contractorWageService;
    }

    private UUID getUserId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    @GetMapping
    public List<ContractorWageResponse> getWages(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) UUID employmentId,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(required = false) LocalDate periodStart,
            @RequestParam(required = false) LocalDate periodEnd
    ) {
        return contractorWageService.getWages(getUserId(jwt), employmentId, paymentStatus, periodStart, periodEnd);
    }

    @GetMapping("/{wageId}")
    public ContractorWageResponse getWageById(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID wageId
    ) {
        return contractorWageService.getWageById(getUserId(jwt), wageId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ContractorWageResponse createWage(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ContractorWageCreateRequest request
    ) {
        return contractorWageService.createWage(getUserId(jwt), request);
    }

    @PutMapping("/{wageId}")
    public ContractorWageResponse updateWage(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID wageId,
            @Valid @RequestBody ContractorWageUpdateRequest request
    ) {
        return contractorWageService.updateWage(getUserId(jwt), wageId, request);
    }
}
