package com.pehchaan.contractor.dto;

import java.util.UUID;

public record WorksiteResponse(
    UUID id,
    String name,
    String city,
    String state,
    String status
) {}
