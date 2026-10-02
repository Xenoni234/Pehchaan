package com.pehchaan.contractor.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.contractor.dto.ContractorWageCreateRequest;
import com.pehchaan.contractor.dto.ContractorWageResponse;
import com.pehchaan.contractor.dto.ContractorWageUpdateRequest;
import com.pehchaan.contractor.service.ContractorWageService;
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

@WebMvcTest({ContractorWageController.class, SecurityConfig.class})
@Import(ContractorWageControllerTest.TestConfig.class)
public class ContractorWageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID mockUserId = UUID.randomUUID();
    private static final UUID mockEmploymentId = UUID.randomUUID();
    private static final UUID mockWageId = UUID.randomUUID();

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public ContractorWageService wageService() {
            return new ContractorWageService(null, null, null) {
                @Override
                public List<ContractorWageResponse> getWages(UUID userId, UUID employmentId, String paymentStatus, LocalDate periodStart, LocalDate periodEnd) {
                    if (userId.equals(mockUserId)) {
                        return List.of(new ContractorWageResponse(
                                mockWageId, mockEmploymentId, UUID.randomUUID(), "Test Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                LocalDate.now().minusDays(10), LocalDate.now(), 10, new BigDecimal("80.0"),
                                new BigDecimal("1000.00"), BigDecimal.ZERO, new BigDecimal("1000.00"), "PENDING", null
                        ));
                    }
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }

                @Override
                public ContractorWageResponse getWageById(UUID userId, UUID wageId) {
                    if (userId.equals(mockUserId) && wageId.equals(mockWageId)) {
                        return new ContractorWageResponse(
                                mockWageId, mockEmploymentId, UUID.randomUUID(), "Test Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                LocalDate.now().minusDays(10), LocalDate.now(), 10, new BigDecimal("80.0"),
                                new BigDecimal("1000.00"), BigDecimal.ZERO, new BigDecimal("1000.00"), "PENDING", null
                        );
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public ContractorWageResponse createWage(UUID userId, ContractorWageCreateRequest request) {
                    if (userId.equals(mockUserId)) {
                        return new ContractorWageResponse(
                                mockWageId, request.employmentId(), UUID.randomUUID(), "Test Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                request.periodStart(), request.periodEnd(), request.daysWorked(), request.hoursWorked(),
                                request.grossAmount(), request.deductions(), request.netAmount(), "PENDING", null
                        );
                    }
                    throw new ResponseStatusException(HttpStatus.FORBIDDEN);
                }

                @Override
                public ContractorWageResponse updateWage(UUID userId, UUID wageId, ContractorWageUpdateRequest request) {
                    if (userId.equals(mockUserId) && wageId.equals(mockWageId)) {
                        return new ContractorWageResponse(
                                mockWageId, mockEmploymentId, UUID.randomUUID(), "Test Worker", 
                                UUID.randomUUID(), "Worksite", UUID.randomUUID(), "Job",
                                request.periodStart(), request.periodEnd(), request.daysWorked(), request.hoursWorked(),
                                request.grossAmount(), request.deductions(), request.netAmount(), request.paymentStatus(), request.paymentDate()
                        );
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }
            };
        }
    }

    @Test
    public void unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/wages"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void workerRole_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/wages")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void adminRole_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/wages")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void getWages_asContractor_returns200() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/wages")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(mockWageId.toString()));
    }

    @Test
    public void createWage_validRequest_returns201() throws Exception {
        ContractorWageCreateRequest request = new ContractorWageCreateRequest(
                mockEmploymentId, LocalDate.now().minusDays(5), LocalDate.now(), 5, new BigDecimal("40.0"),
                new BigDecimal("500.00"), BigDecimal.ZERO, new BigDecimal("500.00")
        );

        mockMvc.perform(post("/api/v1/contractors/me/wages")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(mockWageId.toString()));
    }
    
    @Test
    public void updateWage_validRequest_returns200() throws Exception {
        ContractorWageUpdateRequest request = new ContractorWageUpdateRequest(
                LocalDate.now().minusDays(5), LocalDate.now(), 5, new BigDecimal("40.0"),
                new BigDecimal("500.00"), BigDecimal.ZERO, new BigDecimal("500.00"), "PAID", LocalDate.now()
        );

        mockMvc.perform(put("/api/v1/contractors/me/wages/{wageId}", mockWageId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }
}
