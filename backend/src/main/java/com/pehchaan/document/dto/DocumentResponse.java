package com.pehchaan.document.dto;

import java.time.ZonedDateTime;
import java.util.UUID;

public record DocumentResponse(
        UUID id,
        String documentType,
        String fileName,
        String verificationStatus,
        ZonedDateTime uploadedAt,
        ZonedDateTime verifiedAt
) {
}
