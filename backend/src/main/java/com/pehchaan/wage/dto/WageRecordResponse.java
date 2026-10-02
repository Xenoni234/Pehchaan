package com.pehchaan.wage.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record WageRecordResponse(
        UUID id,
        String contractorName,
        String worksiteName,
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
