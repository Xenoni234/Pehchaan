package com.pehchaan.scheme.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.scheme.dto.WorkerSchemeListResponse;
import com.pehchaan.scheme.dto.WorkerSchemeResponse;
import com.pehchaan.scheme.service.WorkerSchemeService;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@WebMvcTest({WorkerSchemeController.class, SecurityConfig.class})
@Import(WorkerSchemeControllerTest.TestConfig.class)
public class WorkerSchemeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_SCHEMES = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID SCHEME_A1_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID SCHEME_B1_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID GS_1_ID = UUID.fromString("33333333-3333-3333-3333-333333333333");
    private static final UUID GS_2_ID = UUID.fromString("44444444-4444-4444-4444-444444444444");

    private static final UUID SCHEME_NOT_FOUND_ID = UUID.fromString("55555555-5555-5555-5555-555555555555");
    private static final UUID SCHEME_INACTIVE_ID = UUID.fromString("66666666-6666-6666-6666-666666666666");
    private static final UUID SCHEME_DRAFT_ID = UUID.fromString("77777777-7777-7777-7777-777777777777");
    private static final UUID SCHEME_ALREADY_SUBMITTED_ID = UUID.fromString("88888888-8888-8888-8888-888888888888");
    private static final UUID SCHEME_VALID_ID = UUID.fromString("99999999-9999-9999-9999-999999999999");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerSchemeService workerSchemeService() {
            return new WorkerSchemeService(null, null, null) {
                @Override
                public WorkerSchemeListResponse getMySchemes(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        WorkerSchemeResponse a1 = new WorkerSchemeResponse(
                                SCHEME_A1_ID, GS_1_ID, "PM Suraksha Bima Yojana",
                                "Accident insurance scheme", "Government of India", "INSURANCE",
                                "https://example.gov.in", "Eligible workers", "Insurance benefits",
                                "ONLINE", "ACTIVE", "APPROVED", ZonedDateTime.now().minusDays(5), ZonedDateTime.now(), null
                        );
                        return new WorkerSchemeListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        WorkerSchemeResponse b1 = new WorkerSchemeResponse(
                                SCHEME_B1_ID, GS_2_ID, "BOCW Welfare Fund",
                                "Welfare for construction workers", "State Board", "WELFARE",
                                "https://bocw.gov.in", "Registered workers", "Various",
                                "OFFLINE", "ACTIVE", "UNDER_REVIEW", ZonedDateTime.now().minusDays(1), ZonedDateTime.now(), null
                        );
                        return new WorkerSchemeListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_SCHEMES.toString())) {
                        return new WorkerSchemeListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }

                @Override
                public WorkerSchemeResponse applyForScheme(String auth0UserId, UUID schemeId) {
                    if (!auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found");
                    }
                    if (schemeId.equals(SCHEME_NOT_FOUND_ID)) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found");
                    }
                    if (schemeId.equals(SCHEME_INACTIVE_ID)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "Scheme is currently unavailable");
                    }
                    if (schemeId.equals(SCHEME_ALREADY_SUBMITTED_ID)) {
                        throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied");
                    }
                    
                    return new WorkerSchemeResponse(
                            UUID.randomUUID(),
                            schemeId,
                            "Mock Scheme",
                            "Description",
                            "Provider",
                            "Category",
                            "URL",
                            "Eligibility",
                            "Benefits",
                            "Method",
                            "ACTIVE",
                            "SUBMITTED",
                            ZonedDateTime.now(),
                            ZonedDateTime.now(),
                            null
                    );
                }
            };
        }
    }

    @Test
    public void testA_unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/schemes"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void testB_authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/schemes")
                        .with(jwt().jwt(builder -> builder.claim("role", "CONTRACTOR"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testC_authenticatedWorkerWithSchemes_Returns200AndOnlyOwnSchemes_WorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/schemes")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemes[0].id").value(SCHEME_A1_ID.toString()))
                .andExpect(jsonPath("$.schemes.length()").value(1));
    }

    @Test
    public void testF_crossWorkerIsolation_WorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/schemes")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemes[0].id").value(SCHEME_B1_ID.toString()))
                .andExpect(jsonPath("$.schemes.length()").value(1));
    }

    @Test
    public void testD_authenticatedWorkerWithNoSchemes_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/schemes")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_SCHEMES.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemes").isEmpty());
    }

    @Test
    public void testE_authenticatedUserWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/schemes")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void testG_applyUnauthenticated_Returns401() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_VALID_ID + "/apply"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void testH_applyWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_VALID_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.claim("role", "CONTRACTOR"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testI_applyValidScheme_Returns200() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_VALID_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workerStatus").value("SUBMITTED"));
    }

    @Test
    public void testJ_applyInactiveScheme_Returns409() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_INACTIVE_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isConflict());
    }

    @Test
    public void testK_applyAlreadySubmittedScheme_Returns409() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_ALREADY_SUBMITTED_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isConflict());
    }

    @Test
    public void testL_applyUnknownScheme_Returns404() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_NOT_FOUND_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    public void testM_applyUnknownWorker_Returns404() throws Exception {
        mockMvc.perform(post("/api/v1/workers/me/schemes/" + SCHEME_VALID_ID + "/apply")
                        .with(org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt().jwt(builder -> builder.subject(UUID.randomUUID().toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }
}
