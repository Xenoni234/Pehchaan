package com.pehchaan.scheme.controller;

import com.pehchaan.scheme.dto.WorkerSchemeListResponse;
import com.pehchaan.scheme.service.WorkerSchemeService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.pehchaan.scheme.dto.WorkerSchemeResponse;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/workers/me/schemes")
public class WorkerSchemeController {

    private final WorkerSchemeService workerSchemeService;

    public WorkerSchemeController(WorkerSchemeService workerSchemeService) {
        this.workerSchemeService = workerSchemeService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<WorkerSchemeListResponse> getMySchemes(@AuthenticationPrincipal Jwt jwt) {
        WorkerSchemeListResponse response = workerSchemeService.getMySchemes(jwt.getSubject());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{schemeId}/apply")
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<WorkerSchemeResponse> applyForScheme(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID schemeId) {
        WorkerSchemeResponse response = workerSchemeService.applyForScheme(jwt.getSubject(), schemeId);
        return ResponseEntity.ok(response);
    }
}
