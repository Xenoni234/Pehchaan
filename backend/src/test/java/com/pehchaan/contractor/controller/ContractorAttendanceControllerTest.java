package com.pehchaan.contractor.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.contractor.dto.ContractorAttendanceCreateRequest;
import com.pehchaan.contractor.dto.ContractorAttendanceResponse;
import com.pehchaan.contractor.dto.ContractorAttendanceUpdateRequest;
import com.pehchaan.contractor.service.ContractorAttendanceService;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({ContractorAttendanceController.class, SecurityConfig.class})
@Import(ContractorAttendanceControllerTest.TestConfig.class)
public class ContractorAttendanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID mockUserId = UUID.randomUUID();
    private static final UUID mockEmploymentId = UUID.randomUUID();
    private static final UUID mockAttendanceId = UUID.randomUUID();

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public ContractorAttendanceService attendanceService() {
            return new ContractorAttendanceService(null, null, null) {
                @Override
                public List<ContractorAttendanceResponse> getAttendance(UUID userId, UUID employmentId, LocalDate date) {
                    if (userId.equals(mockUserId)) {
                        return List.of(new ContractorAttendanceResponse(
                                mockAttendanceId, mockEmploymentId, UUID.randomUUID(), "Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                LocalDate.now(), null, null, null, "PRESENT"
                        ));
                    }
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }

                @Override
                public ContractorAttendanceResponse createAttendance(UUID userId, ContractorAttendanceCreateRequest request) {
                    if (userId.equals(mockUserId)) {
                        return new ContractorAttendanceResponse(
                                mockAttendanceId, request.employmentId(), UUID.randomUUID(), "Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                request.attendanceDate(), null, null, null, request.status()
                        );
                    }
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }

                @Override
                public ContractorAttendanceResponse updateAttendance(UUID userId, UUID attendanceId, ContractorAttendanceUpdateRequest request) {
                    if (userId.equals(mockUserId) && attendanceId.equals(mockAttendanceId)) {
                        return new ContractorAttendanceResponse(
                                mockAttendanceId, mockEmploymentId, UUID.randomUUID(), "Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                request.attendanceDate(), null, null, null, request.status()
                        );
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }
            };
        }
    }

    @Test
    public void unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/attendance"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void workerRole_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void adminRole_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void getAttendance_asContractor_returns200() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("PRESENT"));
    }

    @Test
    public void createAttendance_validRequest_returns201() throws Exception {
        ContractorAttendanceCreateRequest request = new ContractorAttendanceCreateRequest(
                mockEmploymentId,
                LocalDate.now(),
                null,
                null,
                null,
                "PRESENT"
        );

        mockMvc.perform(post("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PRESENT"));
    }

    @Test
    public void createAttendance_invalidStatus_returns400() throws Exception {
        ContractorAttendanceCreateRequest request = new ContractorAttendanceCreateRequest(
                mockEmploymentId,
                LocalDate.now(),
                null,
                null,
                null,
                "INVALID_STATUS" // Should fail pattern regex
        );

        mockMvc.perform(post("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void createAttendance_invalidHours_returns400() throws Exception {
        ContractorAttendanceCreateRequest request = new ContractorAttendanceCreateRequest(
                mockEmploymentId,
                LocalDate.now(),
                null,
                null,
                BigDecimal.valueOf(-5), // Should fail PositiveOrZero
                "PRESENT"
        );

        mockMvc.perform(post("/api/v1/contractors/me/attendance")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void updateAttendance_validRequest_returns200() throws Exception {
        ContractorAttendanceUpdateRequest request = new ContractorAttendanceUpdateRequest(
                LocalDate.now(),
                null,
                null,
                null,
                "ABSENT"
        );

        mockMvc.perform(put("/api/v1/contractors/me/attendance/{attendanceId}", mockAttendanceId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ABSENT"));
    }
}
