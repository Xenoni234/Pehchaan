package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public class EndEmploymentRequest {
    
    @NotNull(message = "End Date is required")
    private LocalDate endDate;

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }
}
