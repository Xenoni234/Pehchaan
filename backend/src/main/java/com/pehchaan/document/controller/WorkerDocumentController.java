package com.pehchaan.document.controller;

import com.pehchaan.document.dto.DocumentListResponse;
import com.pehchaan.document.service.WorkerDocumentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.util.UUID;
import com.pehchaan.document.dto.DocumentResponse;
import com.pehchaan.document.dto.DocumentAccessResponse;

@RestController
@RequestMapping("/api/v1/workers/me/documents")
public class WorkerDocumentController {

    private final WorkerDocumentService workerDocumentService;

    public WorkerDocumentController(WorkerDocumentService workerDocumentService) {
        this.workerDocumentService = workerDocumentService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<DocumentListResponse> getMyDocuments(@AuthenticationPrincipal Jwt jwt) {
        DocumentListResponse response = workerDocumentService.getMyDocuments(jwt.getSubject());
        return ResponseEntity.ok(response);
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<DocumentResponse> uploadDocument(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam("file") MultipartFile file,
            @RequestParam("documentType") String documentType) {
        DocumentResponse response = workerDocumentService.uploadDocument(jwt.getSubject(), file, documentType);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{documentId}/access")
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<DocumentAccessResponse> getAccessUrl(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID documentId) {
        DocumentAccessResponse response = workerDocumentService.getAccessUrl(jwt.getSubject(), documentId);
        return ResponseEntity.ok(response);
    }
}
