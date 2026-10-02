package com.pehchaan.contractor.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pehchaan.config.SecurityConfig;
import com.pehchaan.contractor.dto.JobCreateRequest;
import com.pehchaan.contractor.dto.JobResponse;
import com.pehchaan.contractor.dto.JobUpdateRequest;
import com.pehchaan.contractor.dto.JobsListResponse;
import com.pehchaan.contractor.service.JobService;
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

@WebMvcTest({JobController.class, SecurityConfig.class})
@Import(JobControllerTest.TestConfig.class)
public class JobControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private static final UUID mockUserId = UUID.randomUUID();
    private static final UUID mockJobId = UUID.randomUUID();
    private static final UUID mockWorksiteId = UUID.randomUUID();
    private static final UUID mockOtherWorksiteId = UUID.randomUUID();

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public JobService jobService() {
            return new JobService(null, null, null) {
                @Override
                public JobsListResponse getMyJobs(UUID userId) {
                    if (userId.equals(mockUserId)) {
                        JobResponse response = new JobResponse();
                        response.setId(mockJobId);
                        response.setTitle("Job 1");
                        return new JobsListResponse(List.of(response));
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public JobResponse getMyJob(UUID userId, UUID jobId) {
                    if (userId.equals(mockUserId) && jobId.equals(mockJobId)) {
                        JobResponse response = new JobResponse();
                        response.setId(mockJobId);
                        response.setTitle("Job 1");
                        return response;
                    }
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                }

                @Override
                public JobResponse createMyJob(UUID userId, JobCreateRequest request) {
                    if (!userId.equals(mockUserId)) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                    }
                    if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date cannot be after end date");
                    }
                    if (request.getWorksiteId().equals(UUID.fromString("00000000-0000-0000-0000-000000000000"))) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                    }
                    JobResponse response = new JobResponse();
                    response.setId(mockJobId);
                    response.setTitle(request.getTitle());
                    response.setStatus("OPEN");
                    return response;
                }

                @Override
                public JobResponse updateMyJob(UUID userId, UUID jobId, JobUpdateRequest request) {
                    if (!userId.equals(mockUserId) || !jobId.equals(mockJobId)) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                    }
                    if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date cannot be after end date");
                    }
                    if (request.getWorksiteId().equals(mockOtherWorksiteId)) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND);
                    }
                    JobResponse response = new JobResponse();
                    response.setId(mockJobId);
                    response.setTitle(request.getTitle());
                    return response;
                }
            };
        }
    }

    @Test
    public void getJobs_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void getJobs_asWorker_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isForbidden());
    }
    
    @Test
    public void getJobs_asAdmin_returns403() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void getJobs_asContractor_returns200() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobs[0].id").value(mockJobId.toString()))
                .andExpect(jsonPath("$.jobs[0].title").value("Job 1"));
    }

    @Test
    public void getJobs_contractorProfileMissing_returns404() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(UUID.randomUUID().toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void createJob_valid_returns200() throws Exception {
        JobCreateRequest request = new JobCreateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("New Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");
        request.setWageAmount(new BigDecimal("900.00"));
        request.setStartDate(LocalDate.of(2026, 10, 10));
        request.setEndDate(LocalDate.of(2026, 12, 10));

        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(mockJobId.toString()))
                .andExpect(jsonPath("$.title").value("New Job"))
                .andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    public void createJob_blankTitle_returns400() throws Exception {
        JobCreateRequest request = new JobCreateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");

        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void createJob_negativeWage_returns400() throws Exception {
        JobCreateRequest request = new JobCreateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("New Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");
        request.setWageAmount(new BigDecimal("-100"));

        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    public void createJob_missingWorksite_returns404() throws Exception {
        JobCreateRequest request = new JobCreateRequest();
        request.setWorksiteId(UUID.fromString("00000000-0000-0000-0000-000000000000"));
        request.setTitle("New Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");

        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound());
    }
    
    @Test
    public void createJob_invalidDateOrdering_returns400() throws Exception {
        JobCreateRequest request = new JobCreateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("New Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");
        request.setStartDate(LocalDate.of(2026, 12, 10));
        request.setEndDate(LocalDate.of(2026, 10, 10)); // End before start

        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
    
    @Test
    public void createJob_maliciousStatus_isIgnored() throws Exception {
        String jsonPayload = """
                {
                  "worksiteId": "%s",
                  "title": "Malicious Status Job",
                  "employmentType": "FULL_TIME",
                  "wageType": "DAILY",
                  "status": "CLOSED"
                }
                """.formatted(mockWorksiteId.toString());
                
        // The DTO doesn't have a status field, so it ignores it. 
        // The service forces "OPEN".
        mockMvc.perform(post("/api/v1/contractors/me/jobs")
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    public void getJob_ownJob_returns200() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs/" + mockJobId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(mockJobId.toString()));
    }

    @Test
    public void getJob_otherContractorsJob_returns404() throws Exception {
        mockMvc.perform(get("/api/v1/contractors/me/jobs/" + UUID.randomUUID())
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void updateJob_ownJob_returns200() throws Exception {
        JobUpdateRequest request = new JobUpdateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("Updated Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");

        mockMvc.perform(put("/api/v1/contractors/me/jobs/" + mockJobId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Job"));
    }
    
    @Test
    public void updateJob_otherContractorsJob_returns404() throws Exception {
        JobUpdateRequest request = new JobUpdateRequest();
        request.setWorksiteId(mockWorksiteId);
        request.setTitle("Updated Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");

        mockMvc.perform(put("/api/v1/contractors/me/jobs/" + UUID.randomUUID())
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound());
    }
    
    @Test
    public void updateJob_otherContractorsWorksite_returns404() throws Exception {
        JobUpdateRequest request = new JobUpdateRequest();
        request.setWorksiteId(mockOtherWorksiteId);
        request.setTitle("Updated Job");
        request.setEmploymentType("FULL_TIME");
        request.setWageType("DAILY");

        mockMvc.perform(put("/api/v1/contractors/me/jobs/" + mockJobId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound());
    }
    
    @Test
    public void updateJob_maliciousFields_areIgnored() throws Exception {
        String jsonPayload = """
                {
                  "worksiteId": "%s",
                  "title": "Malicious Status Job",
                  "employmentType": "FULL_TIME",
                  "wageType": "DAILY",
                  "id": "%s",
                  "contractorId": "%s",
                  "status": "CLOSED"
                }
                """.formatted(mockWorksiteId.toString(), UUID.randomUUID().toString(), UUID.randomUUID().toString());
                
        // The DTO doesn't have id, contractorId, status, so it ignores them. 
        mockMvc.perform(put("/api/v1/contractors/me/jobs/" + mockJobId)
                        .with(jwt().jwt(j -> j.subject(mockUserId.toString())).authorities(new SimpleGrantedAuthority("ROLE_CONTRACTOR")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonPayload))
                .andExpect(status().isOk());
    }
}
