package com.pehchaan.contractor.dto;

import java.util.UUID;

public record WorksiteResponse(
    UUID id,
    String name,
    String city,
    String state,
    String status,
    Double latitude,
    Double longitude,
    java.math.BigDecimal dailyWage
) {
    public WorksiteResponse(UUID id, String name, String city, String state, String status) {
        this(id, name, city, state, status, null, null, null);
    }
}
