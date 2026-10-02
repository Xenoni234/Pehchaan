package com.pehchaan.document.dto;

import java.time.ZonedDateTime;
import java.util.UUID;

public class DocumentAccessResponse {
    private UUID documentId;
    private String url;
    private ZonedDateTime expiresAt;

    public DocumentAccessResponse(UUID documentId, String url, ZonedDateTime expiresAt) {
        this.documentId = documentId;
        this.url = url;
        this.expiresAt = expiresAt;
    }

    public UUID getDocumentId() {
        return documentId;
    }

    public String getUrl() {
        return url;
    }

    public ZonedDateTime getExpiresAt() {
        return expiresAt;
    }
}
