package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record ContractorWageCreateRequest(
        @NotNull(message = "Employment ID is required")
        UUID employmentId,
        
        @NotNull(message = "Period start date is required")
        LocalDate periodStart,
        
        @NotNull(message = "Period end date is required")
        LocalDate periodEnd,
        
        @Min(value = 0, message = "Days worked cannot be negative")
        Integer daysWorked,
        
        @Min(value = 0, message = "Hours worked cannot be negative")
        BigDecimal hoursWorked,
        
        @NotNull(message = "Gross amount is required")
        @Min(value = 0, message = "Gross amount cannot be negative")
        BigDecimal grossAmount,
        
        @Min(value = 0, message = "Deductions cannot be negative")
        BigDecimal deductions,
        
        @NotNull(message = "Net amount is required")
        @Min(value = 0, message = "Net amount cannot be negative")
        BigDecimal netAmount
) {
}
