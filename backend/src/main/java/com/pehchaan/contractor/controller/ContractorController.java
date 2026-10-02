package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.ContractorProfileDto;
import com.pehchaan.contractor.dto.ContractorProfileUpdateRequest;
import com.pehchaan.contractor.service.ContractorService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me")
@PreAuthorize("hasRole('CONTRACTOR')")
public class ContractorController {

    private final ContractorService contractorService;

    public ContractorController(ContractorService contractorService) {
        this.contractorService = contractorService;
    }

    @GetMapping
    public ContractorProfileDto getMyProfile(JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return contractorService.getOwnProfile(userId);
    }

    @PutMapping
    public ContractorProfileDto updateMyProfile(
            @Valid @RequestBody ContractorProfileUpdateRequest request,
            JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return contractorService.updateOwnProfile(userId, request);
    }
}
