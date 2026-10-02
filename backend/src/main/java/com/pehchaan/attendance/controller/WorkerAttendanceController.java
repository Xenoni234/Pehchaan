package com.pehchaan.attendance.controller;

import com.pehchaan.attendance.dto.AttendanceListResponse;
import com.pehchaan.attendance.service.WorkerAttendanceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workers/me/attendance")
public class WorkerAttendanceController {

    private final WorkerAttendanceService workerAttendanceService;

    public WorkerAttendanceController(WorkerAttendanceService workerAttendanceService) {
        this.workerAttendanceService = workerAttendanceService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<AttendanceListResponse> getMyAttendance(@AuthenticationPrincipal Jwt jwt) {
        String auth0UserId = jwt.getSubject();
        AttendanceListResponse response = workerAttendanceService.getMyAttendance(auth0UserId);
        return ResponseEntity.ok(response);
    }
}
