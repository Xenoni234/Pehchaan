package com.pehchaan.contractor.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class JobResponse {
    private UUID id;
    private UUID worksiteId;
    private String worksiteName;
    private String title;
    private String description;
    private String employmentType;
    private String wageType;
    private BigDecimal wageAmount;
    private String status;
    private LocalDate startDate;
    private LocalDate endDate;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getWorksiteId() {
        return worksiteId;
    }

    public void setWorksiteId(UUID worksiteId) {
        this.worksiteId = worksiteId;
    }

    public String getWorksiteName() {
        return worksiteName;
    }

    public void setWorksiteName(String worksiteName) {
        this.worksiteName = worksiteName;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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
