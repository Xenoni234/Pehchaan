package com.pehchaan.contractor.dto;

import java.util.UUID;

public class AssignedWorkerProfileResponse {
    private UUID workerId;
    private String pehchaanId;
    private String name;
    private String phone;
    private String gender;
    private String city;
    private String state;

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

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getState() {
        return state;
    }

    public void setState(String state) {
        this.state = state;
    }
}
