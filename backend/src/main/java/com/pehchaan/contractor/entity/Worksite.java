package com.pehchaan.contractor.entity;

import com.pehchaan.employment.entity.Contractor;
import jakarta.persistence.*;

import java.util.UUID;

@Entity(name = "ContractorWorksite")
@Table(name = "worksites")
public class Worksite {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "contractor_id") // null until a builder's hire request is accepted
    private Contractor contractor;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(length = 100)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(length = 50)
    private String status = "ACTIVE";

    // Added by V12 for GPS check-in and builder sites.
    private Double latitude;

    private Double longitude;

    @Column(name = "daily_wage", nullable = false, precision = 10, scale = 2)
    private java.math.BigDecimal dailyWage = new java.math.BigDecimal("650");

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public java.math.BigDecimal getDailyWage() { return dailyWage; }
    public void setDailyWage(java.math.BigDecimal dailyWage) { this.dailyWage = dailyWage; }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public Contractor getContractor() {
        return contractor;
    }

    public void setContractor(Contractor contractor) {
        this.contractor = contractor;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
