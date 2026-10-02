package com.pehchaan.scheme.dto;

import java.time.ZonedDateTime;
import java.util.UUID;

public record WorkerSchemeResponse(
        UUID id,
        UUID schemeId,
        String name,
        String shortDescription,
        String provider,
        String category,
        String officialUrl,
        String eligibilitySummary,
        String benefitsSummary,
        String applicationMethod,
        String schemeStatus,
        String workerStatus,
        ZonedDateTime submittedAt,
        ZonedDateTime lastUpdatedAt,
        String remarks
) {
}
