package com.pehchaan.attendance.controller;

import com.pehchaan.attendance.dto.AttendanceListResponse;
import com.pehchaan.attendance.dto.AttendanceResponse;
import com.pehchaan.attendance.service.WorkerAttendanceService;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerAttendanceController.class, SecurityConfig.class})
@Import(WorkerAttendanceControllerTest.TestConfig.class)
public class WorkerAttendanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_RECORDS = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID ATTENDANCE_A1_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID ATTENDANCE_B1_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerAttendanceService workerAttendanceService() {
            return new WorkerAttendanceService(null, null) {
                @Override
                public AttendanceListResponse getMyAttendance(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        AttendanceResponse a1 = new AttendanceResponse(
                                ATTENDANCE_A1_ID,
                                LocalDate.of(2026, 9, 30),
                                OffsetDateTime.of(2026, 9, 30, 9, 0, 0, 0, ZoneOffset.ofHoursMinutes(5, 30)),
                                OffsetDateTime.of(2026, 9, 30, 18, 0, 0, 0, ZoneOffset.ofHoursMinutes(5, 30)),
                                BigDecimal.valueOf(9),
                                "PRESENT"
                        );
                        return new AttendanceListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        AttendanceResponse b1 = new AttendanceResponse(
                                ATTENDANCE_B1_ID,
                                LocalDate.of(2026, 9, 30),
                                OffsetDateTime.of(2026, 9, 30, 9, 30, 0, 0, ZoneOffset.ofHoursMinutes(5, 30)),
                                OffsetDateTime.of(2026, 9, 30, 18, 30, 0, 0, ZoneOffset.ofHoursMinutes(5, 30)),
                                BigDecimal.valueOf(9),
                                "PRESENT"
                        );
                        return new AttendanceListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_RECORDS.toString())) {
                        return new AttendanceListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }
            };
        }
    }

    // Test A — Unauthenticated
    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/attendance"))
                .andExpect(status().isUnauthorized());
    }

    // Test B — Authenticated but not WORKER
    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/attendance")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    // Test C — Valid WORKER with records and F — Cross-worker isolation (Only sees own records)
    @Test
    public void authenticatedWorkerWithRecords_Returns200AndOnlyOwnRecords_IsolationWorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/attendance")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendance[0].id").value(ATTENDANCE_A1_ID.toString()))
                .andExpect(jsonPath("$.attendance.length()").value(1));
    }

    @Test
    public void authenticatedWorkerWithRecords_Returns200AndOnlyOwnRecords_IsolationWorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/attendance")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendance[0].id").value(ATTENDANCE_B1_ID.toString()))
                .andExpect(jsonPath("$.attendance.length()").value(1));
    }

    // Test D — Valid WORKER with no profile
    @Test
    public void authenticatedWorkerWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/attendance")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test E — Valid WORKER with no employment records
    @Test
    public void authenticatedWorkerWithNoEmployment_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/attendance")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_RECORDS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attendance").isEmpty());
    }
}
