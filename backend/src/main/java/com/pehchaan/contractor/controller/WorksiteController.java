package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.WorksiteCreateRequest;
import com.pehchaan.contractor.dto.WorksiteResponse;
import com.pehchaan.contractor.dto.WorksiteUpdateRequest;
import com.pehchaan.contractor.dto.WorksitesListResponse;
import com.pehchaan.contractor.service.WorksiteService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me/worksites")
@PreAuthorize("hasRole('CONTRACTOR')")
public class WorksiteController {

    private final WorksiteService worksiteService;

    public WorksiteController(WorksiteService worksiteService) {
        this.worksiteService = worksiteService;
    }

    @GetMapping
    public WorksitesListResponse getMyWorksites(JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return worksiteService.getMyWorksites(userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorksiteResponse createMyWorksite(
            @Valid @RequestBody WorksiteCreateRequest request,
            JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return worksiteService.createMyWorksite(userId, request);
    }

    @GetMapping("/{worksiteId}")
    public WorksiteResponse getMyWorksite(
            @PathVariable UUID worksiteId,
            JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return worksiteService.getMyWorksite(userId, worksiteId);
    }

    @PutMapping("/{worksiteId}")
    public WorksiteResponse updateMyWorksite(
            @PathVariable UUID worksiteId,
            @Valid @RequestBody WorksiteUpdateRequest request,
            JwtAuthenticationToken jwt) {
        UUID userId = UUID.fromString(jwt.getToken().getSubject());
        return worksiteService.updateMyWorksite(userId, worksiteId, request);
    }
}
