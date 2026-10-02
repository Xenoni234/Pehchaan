package com.pehchaan.contractor.dto;

import java.util.UUID;

public class AvailableWorkerResponse {
    private UUID workerId;
    private String pehchaanId;
    private String name;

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

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }
}
