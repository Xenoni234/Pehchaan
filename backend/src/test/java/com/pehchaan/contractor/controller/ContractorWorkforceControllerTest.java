package com.pehchaan.contractor.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.contractor.dto.*;
import com.pehchaan.contractor.service.ContractorWorkforceService;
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

@WebMvcTest({ContractorWorkforceController.class, SecurityConfig.class})
@Import(ContractorWorkforceControllerTest.TestConfig.class)
public class ContractorWorkforceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID mockUserId = UUID.randomUUID();
    private static final UUID mockJobId = UUID.randomUUID();
    private static final UUID mockEmploymentId = UUID.randomUUID();

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public ContractorWorkforceService workforceService() {
            return new ContractorWorkforceService(null, null, null, null) {
                @Override
                public WorkforceListResponse getWorkforce(UUID userId) {
                    if (userId.equals(mockUserId)) {
                        WorkforceResponse res = new WorkforceResponse();
                        res.setEmploymentId(mockEmploymentId);
                        res.setWorkerName("Ramesh");
                        return new WorkforceListResponse(List.of(res));
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public WorkforceResponse assignWorker(UUID userId, UUID jobId, WorkerAssignmentRequest request) {
                    if (userId.equals(mockUserId) && jobId.equals(mockJobId)) {
                        WorkforceResponse res = new WorkforceResponse();
                        res.setEmploymentId(mockEmploymentId);
                        res.setStatus("ACTIVE");
                        return res;
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public WorkforceResponse getEmployment(UUID userId, UUID employmentId) {
                    if (userId.equals(mockUserId) && employmentId.equals(mockEmploymentId)) {
                        WorkforceResponse res = new WorkforceResponse();
                        res.setEmploymentId(mockEmploymentId);
                        return res;
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public AssignedWorkerProfileResponse getAssignedWorkerProfile(UUID userId, UUID employmentId) {
                    if (userId.equals(mockUserId) && employmentId.equals(mockEmploymentId)) {
                        AssignedWorkerProfileResponse res = new AssignedWorkerProfileResponse();
                        res.setName("Test Worker");
                        res.setWorkerId(UUID.randomUUID());
                        return res;
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }
            };
        }
    }

    @Test
    public void getWorkforce_AsContractor_ShouldReturnList() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/workforce")
                .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workforce[0].workerName").value("Ramesh"));
    }

    @Test
    public void getWorkforce_AsWorker_ShouldReturnForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/workforce")
                .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void assignWorker_ValidRequest_ShouldReturnCreated() throws Exception {
        WorkerAssignmentRequest req = new WorkerAssignmentRequest();
        req.setWorkerId(UUID.randomUUID());
        req.setStartDate(LocalDate.now());
        req.setWage(new BigDecimal("600.00"));
        
        mockMvc.perform(post("/api/v1/contractors/me/jobs/{jobId}/workers", mockJobId)
                .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    public void getEmployment_NotOwnedByContractor_ShouldReturnNotFound() throws Exception {
        UUID otherId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/contractors/me/workforce/{id}", mockEmploymentId)
                .with(jwt().jwt(j -> j.subject(otherId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void getAssignedWorkerProfile_AsContractor_Valid_ShouldReturnProfile() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/workforce/{id}/worker", mockEmploymentId)
                .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Worker"));
    }

    @Test
    public void getAssignedWorkerProfile_AsContractor_NotOwned_ShouldReturnNotFound() throws Exception {
        UUID otherId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/contractors/me/workforce/{id}/worker", mockEmploymentId)
                .with(jwt().jwt(j -> j.subject(otherId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void getAssignedWorkerProfile_AsWorker_ShouldReturnForbidden() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/workforce/{id}/worker", mockEmploymentId)
                .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }
}
