package com.pehchaan.contractor.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public class WorkforceResponse {
    private UUID employmentId;
    private UUID workerId;
    private String pehchaanId;
    private String workerName;
    private String workerPhone;
    private UUID jobId;
    private String jobTitle;
    private UUID worksiteId;
    private String worksiteName;
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal wage;
    private String status;

    public UUID getEmploymentId() {
        return employmentId;
    }

    public void setEmploymentId(UUID employmentId) {
        this.employmentId = employmentId;
    }

    public UUID getWorkerId() {
        return workerId;
    }

    public void setWorkerId(UUID workerId) {
        this.workerId = workerId;
    }

    public String getPehchaanId() {
        return pehchaanId;
    }

    public void setPehchaanId(String pehchaanId) {
        this.pehchaanId = pehchaanId;
    }

    public String getWorkerName() {
        return workerName;
    }

    public void setWorkerName(String workerName) {
        this.workerName = workerName;
    }

    public String getWorkerPhone() {
        return workerPhone;
    }

    public void setWorkerPhone(String workerPhone) {
        this.workerPhone = workerPhone;
    }

    public UUID getJobId() {
        return jobId;
    }

    public void setJobId(UUID jobId) {
        this.jobId = jobId;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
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

    public BigDecimal getWage() {
        return wage;
    }

    public void setWage(BigDecimal wage) {
        this.wage = wage;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
