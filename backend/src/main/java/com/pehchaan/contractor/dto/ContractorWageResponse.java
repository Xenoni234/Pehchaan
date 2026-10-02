package com.pehchaan.contractor.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record ContractorWageResponse(
        UUID id,
        UUID employmentId,
        UUID workerId,
        String workerName,
        UUID worksiteId,
        String worksiteName,
        UUID jobId,
        String jobTitle,
        LocalDate periodStart,
        LocalDate periodEnd,
        Integer daysWorked,
        BigDecimal hoursWorked,
        BigDecimal grossAmount,
        BigDecimal deductions,
        BigDecimal netAmount,
        String paymentStatus,
        LocalDate paymentDate
) {
}
