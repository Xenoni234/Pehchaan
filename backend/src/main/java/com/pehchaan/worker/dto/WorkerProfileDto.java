package com.pehchaan.worker.dto;

import java.util.UUID;
import java.time.LocalDate;

public class WorkerProfileDto {
    private UUID id;
    private String pehchaanId;
    private String name;
    private LocalDate dob;
    private String gender;
    private String phone;
    private String email;
    private String address;
    private String city;
    private String state;
    private String postal;
    private String verificationStatus;
    private String category;
    private String emergencyName;
    private String emergencyPhone;
    private String emergencyRelationship;

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getEmergencyName() { return emergencyName; }
    public void setEmergencyName(String emergencyName) { this.emergencyName = emergencyName; }
    public String getEmergencyPhone() { return emergencyPhone; }
    public void setEmergencyPhone(String emergencyPhone) { this.emergencyPhone = emergencyPhone; }
    public String getEmergencyRelationship() { return emergencyRelationship; }
    public void setEmergencyRelationship(String emergencyRelationship) { this.emergencyRelationship = emergencyRelationship; }

    // Getters and Setters
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getPehchaanId() { return pehchaanId; }
    public void setPehchaanId(String pehchaanId) { this.pehchaanId = pehchaanId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public LocalDate getDob() { return dob; }
    public void setDob(LocalDate dob) { this.dob = dob; }
    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getPostal() { return postal; }
    public void setPostal(String postal) { this.postal = postal; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
}
