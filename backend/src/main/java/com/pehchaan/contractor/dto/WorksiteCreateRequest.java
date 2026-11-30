package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record WorksiteCreateRequest(
    @NotBlank(message = "Name cannot be blank")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    String name,

    @Size(max = 100, message = "City must not exceed 100 characters")
    String city,

    @Size(max = 100, message = "State must not exceed 100 characters")
    String state,

    // Site GPS point, used for workers' GPS check-in (optional).
    @jakarta.validation.constraints.DecimalMin(value = "-90.0", message = "Latitude must be between -90 and 90")
    @jakarta.validation.constraints.DecimalMax(value = "90.0", message = "Latitude must be between -90 and 90")
    Double latitude,

    @jakarta.validation.constraints.DecimalMin(value = "-180.0", message = "Longitude must be between -180 and 180")
    @jakarta.validation.constraints.DecimalMax(value = "180.0", message = "Longitude must be between -180 and 180")
    Double longitude,

    @jakarta.validation.constraints.DecimalMin(value = "100", message = "Daily wage must be at least ₹100")
    @jakarta.validation.constraints.DecimalMax(value = "10000", message = "Daily wage must be at most ₹10,000")
    java.math.BigDecimal dailyWage
) {
    public WorksiteCreateRequest(String name, String city, String state) {
        this(name, city, state, null, null, null);
    }
}
