package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ContractorWageUpdateRequest(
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
        BigDecimal netAmount,
        
        @NotNull(message = "Payment status is required")
        @Pattern(regexp = "^(PENDING|PROCESSING|PAID|FAILED)$", message = "Invalid payment status")
        String paymentStatus,
        
        LocalDate paymentDate
) {
}
