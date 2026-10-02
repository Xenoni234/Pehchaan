package com.pehchaan.contractor.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ContractorAttendanceCreateRequest(
        @NotNull UUID employmentId,
        @NotNull LocalDate attendanceDate,
        OffsetDateTime checkIn,
        OffsetDateTime checkOut,
        @PositiveOrZero BigDecimal hoursWorked,
        @NotNull @jakarta.validation.constraints.Pattern(regexp = "^(PRESENT|ABSENT|HALF_DAY|ON_LEAVE)$") String status
) {
}
