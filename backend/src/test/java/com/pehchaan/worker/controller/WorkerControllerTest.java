package com.pehchaan.worker.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.worker.dto.WorkerProfileDto;
import com.pehchaan.worker.dto.WorkerProfileUpdateRequest;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.service.WorkerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.http.MediaType;
import com.fasterxml.jackson.databind.ObjectMapper;

@WebMvcTest({WorkerController.class, SecurityConfig.class})
@Import(WorkerControllerTest.TestConfig.class)
public class WorkerControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID KNOWN_USER_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerService workerService() {
            return new WorkerService(null) {
                @Override
                public WorkerProfileDto getWorkerProfile(UUID userId) {
                    if (userId.equals(KNOWN_USER_ID)) {
                        WorkerProfileDto dto = new WorkerProfileDto();
                        dto.setId(userId);
                        dto.setName("Test Worker");
                        return dto;
                    }
                    throw new WorkerNotFoundException("Worker profile not found for user");
                }
                @Override
                public WorkerProfileDto updateWorkerProfile(UUID userId, WorkerProfileUpdateRequest req) {
                    if (userId.equals(KNOWN_USER_ID)) {
                        WorkerProfileDto dto = new WorkerProfileDto();
                        dto.setId(userId);
                        dto.setName(req.getName());
                        return dto;
                    }
                    throw new WorkerNotFoundException("Worker profile not found for user");
                }
            };
        }
    }

    @Autowired
    private ObjectMapper objectMapper;

    // Test A: Unauthenticated request -> 401
    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me"))
                .andExpect(status().isUnauthorized());
    }

    // Test B: Authenticated user without WORKER authority -> 403
    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    // Test C: Authenticated WORKER with matching worker -> 200 + correct WorkerProfileDto
    @Test
    public void authenticatedWorkerWithProfile_Returns200() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me")
                        .with(jwt().jwt(builder -> builder.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk());
    }

    // Test D: Authenticated WORKER without worker profile -> 404
    @Test
    public void authenticatedWorkerWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void putUpdateProfile_AuthenticatedWorker_Returns200() throws Exception {
        WorkerProfileUpdateRequest req = new WorkerProfileUpdateRequest();
        req.setName("Updated Name");

        mockMvc.perform(put("/api/v1/workers/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req))
                        .with(jwt().jwt(builder -> builder.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk());
    }

    @Test
    public void putUpdateProfile_ImmutableFieldsIgnored_Returns200() throws Exception {
        String jsonPayload = "{\"name\":\"Updated Name\",\"id\":\"some-id\",\"userId\":\"some-user-id\",\"pehchaanId\":\"NEW-ID\",\"verificationStatus\":\"VERIFIED\"}";

        mockMvc.perform(put("/api/v1/workers/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonPayload)
                        .with(jwt().jwt(builder -> builder.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.id").value(KNOWN_USER_ID.toString()))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.name").value("Updated Name"));
    }

    @Test
    public void putUpdateProfile_InvalidName_Returns400() throws Exception {
        WorkerProfileUpdateRequest req = new WorkerProfileUpdateRequest();
        req.setName(""); // Blank name should fail validation

        mockMvc.perform(put("/api/v1/workers/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req))
                        .with(jwt().jwt(builder -> builder.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isBadRequest());
    }
}
