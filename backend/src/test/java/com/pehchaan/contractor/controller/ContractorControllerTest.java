package com.pehchaan.contractor.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.contractor.dto.ContractorProfileDto;
import com.pehchaan.contractor.dto.ContractorProfileUpdateRequest;
import com.pehchaan.contractor.service.ContractorService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({ContractorController.class, SecurityConfig.class})
@Import(ContractorControllerTest.TestConfig.class)
class ContractorControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID KNOWN_USER_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID CONTRACTOR_ID = UUID.fromString("10000000-0000-0000-0000-000000000000");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public ContractorService contractorService() {
            return new ContractorService(null) {
                @Override
                public ContractorProfileDto getOwnProfile(UUID userId) {
                    if (userId.equals(KNOWN_USER_ID)) {
                        return new ContractorProfileDto(CONTRACTOR_ID, "ABC Construction", null);
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found");
                }
                @Override
                public ContractorProfileDto updateOwnProfile(UUID userId, ContractorProfileUpdateRequest request) {
                    if (userId.equals(KNOWN_USER_ID)) {
                        return new ContractorProfileDto(CONTRACTOR_ID, request.companyName(), null);
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found");
                }
            };
        }
    }

    @Test
    void testUnauthenticatedGet() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testWorkerGet() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void testAdminGet() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "ADMIN"))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void testContractorGet() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("ABC Construction"))
                .andExpect(jsonPath("$.userId").doesNotExist())
                .andExpect(jsonPath("$.role").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void testContractorWithoutProfile() throws Exception {
        UUID newUserId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(newUserId.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void testValidPut() throws Exception {
        ContractorProfileUpdateRequest updateRequest = new ContractorProfileUpdateRequest("XYZ Construction");

        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("XYZ Construction"));
    }

    @Test
    void testBlankCompanyNamePut() throws Exception {
        ContractorProfileUpdateRequest updateRequest = new ContractorProfileUpdateRequest("   ");

        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testOversizedCompanyNamePut() throws Exception {
        String oversizedName = "A".repeat(256);
        ContractorProfileUpdateRequest updateRequest = new ContractorProfileUpdateRequest(oversizedName);

        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testImmutableFieldsPut() throws Exception {
        // Attempting to send extra fields in JSON should be ignored by the DTO mapper
        String maliciousJson = """
            {
                "id": "00000000-0000-0000-0000-000000000000",
                "userId": "00000000-0000-0000-0000-000000000000",
                "createdAt": "2020-01-01T00:00:00Z",
                "companyName": "New Company"
            }
            """;

        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "CONTRACTOR"))
                                .authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(maliciousJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.companyName").value("New Company"))
                .andExpect(jsonPath("$.id").value(CONTRACTOR_ID.toString())); // id should NOT change
    }

    @Test
    void testWorkerPut() throws Exception {
        ContractorProfileUpdateRequest updateRequest = new ContractorProfileUpdateRequest("XYZ Construction");
        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new SimpleGrantedAuthority("ROLE_WORKER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isForbidden());
    }

    @Test
    void testAdminPut() throws Exception {
        ContractorProfileUpdateRequest updateRequest = new ContractorProfileUpdateRequest("XYZ Construction");
        mockMvc.perform(put("/api/v1/contractors/me")
                        .with(jwt().jwt(jwt -> jwt.subject(KNOWN_USER_ID.toString()).claim("role", "ADMIN"))
                                .authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isForbidden());
    }
}
