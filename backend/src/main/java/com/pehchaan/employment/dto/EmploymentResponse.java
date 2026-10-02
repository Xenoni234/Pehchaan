package com.pehchaan.employment.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record EmploymentResponse(
    UUID id,
    String projectName,
    String contractorName,
    String location,
    String role,
    BigDecimal wageAmount,
    String wageType,
    LocalDate startDate,
    LocalDate endDate,
    String status
) {
}
