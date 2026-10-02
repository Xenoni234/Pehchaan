package com.pehchaan.contractor.controller;

import com.pehchaan.contractor.dto.ContractorAttendanceCreateRequest;
import com.pehchaan.contractor.dto.ContractorAttendanceResponse;
import com.pehchaan.contractor.dto.ContractorAttendanceUpdateRequest;
import com.pehchaan.contractor.service.ContractorAttendanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/contractors/me/attendance")
@PreAuthorize("hasRole('CONTRACTOR')")
public class ContractorAttendanceController {

    private final ContractorAttendanceService contractorAttendanceService;

    public ContractorAttendanceController(ContractorAttendanceService contractorAttendanceService) {
        this.contractorAttendanceService = contractorAttendanceService;
    }

    @GetMapping
    public ResponseEntity<List<ContractorAttendanceResponse>> getAttendance(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) UUID employmentId,
            @RequestParam(required = false) LocalDate date
    ) {
        UUID userId = UUID.fromString(jwt.getSubject());
        List<ContractorAttendanceResponse> attendance = contractorAttendanceService.getAttendance(userId, employmentId, date);
        return ResponseEntity.ok(attendance);
    }

    @PostMapping
    public ResponseEntity<ContractorAttendanceResponse> createAttendance(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ContractorAttendanceCreateRequest request
    ) {
        UUID userId = UUID.fromString(jwt.getSubject());
        ContractorAttendanceResponse response = contractorAttendanceService.createAttendance(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{attendanceId}")
    public ResponseEntity<ContractorAttendanceResponse> updateAttendance(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID attendanceId,
            @Valid @RequestBody ContractorAttendanceUpdateRequest request
    ) {
        UUID userId = UUID.fromString(jwt.getSubject());
        ContractorAttendanceResponse response = contractorAttendanceService.updateAttendance(userId, attendanceId, request);
        return ResponseEntity.ok(response);
    }
}
