package com.pehchaan.opportunity.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ApplicantResponse(
        UUID applicationId,
        UUID workerId,
        String workerName,
        String pehchaanId,
        String phone,
        String category,
        String status,
        OffsetDateTime appliedAt
) {
}
