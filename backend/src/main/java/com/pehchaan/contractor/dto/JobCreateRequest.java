package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class JobCreateRequest {

    @NotNull(message = "Worksite ID is required")
    private UUID worksiteId;

    @NotBlank(message = "Title is required")
    @Size(max = 255, message = "Title must not exceed 255 characters")
    private String title;

    private String description;

    @NotBlank(message = "Employment type is required")
    private String employmentType;

    @NotBlank(message = "Wage type is required")
    private String wageType;

    @PositiveOrZero(message = "Wage amount must not be negative")
    private BigDecimal wageAmount;

    private LocalDate startDate;
    private LocalDate endDate;

    public UUID getWorksiteId() {
        return worksiteId;
    }

    public void setWorksiteId(UUID worksiteId) {
        this.worksiteId = worksiteId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getEmploymentType() {
        return employmentType;
    }

    public void setEmploymentType(String employmentType) {
        this.employmentType = employmentType;
    }

    public String getWageType() {
        return wageType;
    }

    public void setWageType(String wageType) {
        this.wageType = wageType;
    }

    public BigDecimal getWageAmount() {
        return wageAmount;
    }

    public void setWageAmount(BigDecimal wageAmount) {
        this.wageAmount = wageAmount;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }
}
