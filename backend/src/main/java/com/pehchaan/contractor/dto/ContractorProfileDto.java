package com.pehchaan.contractor.dto;

import java.time.ZonedDateTime;
import java.util.UUID;

public record ContractorProfileDto(
    UUID id,
    String companyName,
    ZonedDateTime createdAt
) {}
