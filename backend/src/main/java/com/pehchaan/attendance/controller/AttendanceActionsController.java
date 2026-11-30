package com.pehchaan.attendance.controller;

import com.pehchaan.attendance.entity.Attendance;
import com.pehchaan.attendance.service.AttendanceActionsService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
public class AttendanceActionsController {

    private final AttendanceActionsService service;

    public AttendanceActionsController(AttendanceActionsService service) {
        this.service = service;
    }

    /** Worker ends their day; hours worked are computed from check-in. */
    @PostMapping("/api/v1/workers/me/attendance/{attendanceId}/check-out")
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public Map<String, Object> checkOut(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID attendanceId) {
        Attendance a = service.checkOut(UUID.fromString(jwt.getSubject()), attendanceId);
        return Map.of("id", a.getId(), "checkOut", a.getCheckOut(), "hoursWorked", a.getHoursWorked());
    }

    /** Contractor confirms a worker's GPS self check-in. */
    @PatchMapping("/api/v1/contractors/me/attendance/{attendanceId}/approve")
    @PreAuthorize("hasAuthority('ROLE_CONTRACTOR')")
    public Map<String, Object> approve(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID attendanceId) {
        Attendance a = service.approve(UUID.fromString(jwt.getSubject()), attendanceId);
        return Map.of("id", a.getId(), "approvedAt", a.getApprovedAt());
    }
}
