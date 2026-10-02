package com.pehchaan.wage.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.wage.dto.WageRecordListResponse;
import com.pehchaan.wage.dto.WageRecordResponse;
import com.pehchaan.wage.service.WorkerWageService;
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
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerWageController.class, SecurityConfig.class})
@Import(WorkerWageControllerTest.TestConfig.class)
public class WorkerWageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_RECORDS = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID WAGE_A1_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID WAGE_B1_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerWageService workerWageService() {
            return new WorkerWageService(null, null) {
                @Override
                public WageRecordListResponse getMyWages(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        WageRecordResponse a1 = new WageRecordResponse(
                                WAGE_A1_ID,
                                "Contractor A",
                                "Worksite A",
                                "Job A",
                                LocalDate.of(2026, 9, 1),
                                LocalDate.of(2026, 9, 30),
                                24,
                                BigDecimal.valueOf(192),
                                BigDecimal.valueOf(24000),
                                BigDecimal.valueOf(500),
                                BigDecimal.valueOf(23500),
                                "PAID",
                                LocalDate.of(2026, 10, 1)
                        );
                        return new WageRecordListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        WageRecordResponse b1 = new WageRecordResponse(
                                WAGE_B1_ID,
                                "Contractor B",
                                "Worksite B",
                                "Job B",
                                LocalDate.of(2026, 9, 1),
                                LocalDate.of(2026, 9, 30),
                                20,
                                BigDecimal.valueOf(160),
                                BigDecimal.valueOf(20000),
                                BigDecimal.ZERO,
                                BigDecimal.valueOf(20000),
                                "PENDING",
                                null
                        );
                        return new WageRecordListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_RECORDS.toString())) {
                        return new WageRecordListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }
            };
        }
    }

    // Test A — Unauthenticated
    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/wages"))
                .andExpect(status().isUnauthorized());
    }

    // Test B — Authenticated but not WORKER
    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/wages")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    // Test C — Valid WORKER with records and F — Cross-worker isolation (Only sees own records)
    @Test
    public void authenticatedWorkerWithRecords_Returns200AndOnlyOwnRecords_IsolationWorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/wages")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wages[0].id").value(WAGE_A1_ID.toString()))
                .andExpect(jsonPath("$.wages.length()").value(1));
    }

    @Test
    public void authenticatedWorkerWithRecords_Returns200AndOnlyOwnRecords_IsolationWorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/wages")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wages[0].id").value(WAGE_B1_ID.toString()))
                .andExpect(jsonPath("$.wages.length()").value(1));
    }

    // Test D — Valid WORKER with no profile
    @Test
    public void authenticatedWorkerWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/wages")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test E — Valid WORKER with no wage records
    @Test
    public void authenticatedWorkerWithNoWages_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/wages")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_RECORDS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.wages").isEmpty());
    }
}
