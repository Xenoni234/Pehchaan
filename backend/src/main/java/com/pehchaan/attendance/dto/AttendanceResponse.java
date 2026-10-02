package com.pehchaan.attendance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record AttendanceResponse(
        UUID id,
        LocalDate attendanceDate,
        OffsetDateTime checkIn,
        OffsetDateTime checkOut,
        BigDecimal hoursWorked,
        String status
) {
}
