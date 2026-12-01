package com.pehchaan.contractor.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;

public record ContractorAttendanceResponse(
        UUID id,
        UUID employmentId,
        UUID workerId,
        String workerName,
        UUID worksiteId,
        String worksiteName,
        UUID jobId,
        String jobTitle,
        LocalDate attendanceDate,
        OffsetDateTime checkIn,
        OffsetDateTime checkOut,
        BigDecimal hoursWorked,
        String status,
        Integer distanceMeters,
        OffsetDateTime approvedAt,
        String markedVia
) {
    public ContractorAttendanceResponse(UUID id, UUID employmentId, UUID workerId, String workerName, UUID worksiteId,
                                        String worksiteName, UUID jobId, String jobTitle, LocalDate attendanceDate,
                                        OffsetDateTime checkIn, OffsetDateTime checkOut, BigDecimal hoursWorked, String status) {
        this(id, employmentId, workerId, workerName, worksiteId, worksiteName, jobId, jobTitle, attendanceDate,
                checkIn, checkOut, hoursWorked, status, null, null, null);
    }

    public ContractorAttendanceResponse(UUID id, UUID employmentId, UUID workerId, String workerName, UUID worksiteId,
                                        String worksiteName, UUID jobId, String jobTitle, LocalDate attendanceDate,
                                        OffsetDateTime checkIn, OffsetDateTime checkOut, BigDecimal hoursWorked, String status,
                                        Integer distanceMeters, OffsetDateTime approvedAt) {
        this(id, employmentId, workerId, workerName, worksiteId, worksiteName, jobId, jobTitle, attendanceDate,
                checkIn, checkOut, hoursWorked, status, distanceMeters, approvedAt, null);
    }
}
