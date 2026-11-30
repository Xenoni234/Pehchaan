package com.pehchaan.opportunity.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record OpportunityResponse(
        UUID jobId,
        String title,
        String description,
        String contractorName,
        String worksiteName,
        String location,
        Double latitude,
        Double longitude,
        BigDecimal wageAmount,
        String wageType,
        String employmentType,
        LocalDate startDate,
        boolean applied
) {
}
