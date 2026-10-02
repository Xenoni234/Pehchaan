package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class WorkerAssignmentRequest {
    
    @NotNull(message = "Worker ID is required")
    private UUID workerId;

    @NotNull(message = "Start Date is required")
    private LocalDate startDate;

    @PositiveOrZero(message = "Wage must be zero or positive")
    private BigDecimal wage;

    public UUID getWorkerId() {
        return workerId;
    }

    public void setWorkerId(UUID workerId) {
        this.workerId = workerId;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public BigDecimal getWage() {
        return wage;
    }

    public void setWage(BigDecimal wage) {
        this.wage = wage;
    }
}
