package com.pehchaan.employment.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.employment.dto.EmploymentsListResponse;
import com.pehchaan.employment.service.WorkerEmploymentService;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerEmploymentController.class, SecurityConfig.class})
@Import(WorkerEmploymentControllerTest.TestConfig.class)
public class WorkerEmploymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID KNOWN_USER_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID USER_WITH_NO_RECORDS = UUID.fromString("00000000-0000-0000-0000-000000000002");
    private static final UUID WORKER_A_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerEmploymentService workerEmploymentService() {
            return new WorkerEmploymentService(null, null) {
                @Override
                public EmploymentsListResponse getMyEmployments(String auth0UserId) {
                    if (auth0UserId.equals(KNOWN_USER_ID.toString())) {
                        com.pehchaan.employment.dto.EmploymentResponse response = new com.pehchaan.employment.dto.EmploymentResponse(
                                WORKER_A_ID, "Project A", "Contractor A", "Pune", "Mason", java.math.BigDecimal.valueOf(800), "DAY", java.time.LocalDate.now(), null, "ACTIVE"
                        );
                        return new EmploymentsListResponse(List.of(response));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_RECORDS.toString())) {
                        return new EmploymentsListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }
            };
        }
    }

    // Test A — Unauthenticated
    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/employments"))
                .andExpect(status().isUnauthorized());
    }

    // Test B — Authenticated but not WORKER
    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/employments")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    // Test C — Valid WORKER with records and F — Cross-worker isolation (Only sees own records)
    @Test
    public void authenticatedWorkerWithRecords_Returns200AndOnlyOwnRecords() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/employments")
                        .with(jwt().jwt(builder -> builder.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.employments[0].projectName").value("Project A"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.employments[0].id").value(WORKER_A_ID.toString()))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.employments.length()").value(1));
    }

    // Test D — Valid WORKER with no profile
    @Test
    public void authenticatedWorkerWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/employments")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    // Test E — Valid WORKER with no employment records
    @Test
    public void authenticatedWorkerWithNoEmployment_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/employments")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_RECORDS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.employments").isEmpty());
    }
}
