package com.pehchaan.skill.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.skill.dto.WorkerSkillListResponse;
import com.pehchaan.skill.dto.WorkerSkillResponse;
import com.pehchaan.skill.service.WorkerSkillService;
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

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerSkillController.class, SecurityConfig.class})
@Import(WorkerSkillControllerTest.TestConfig.class)
public class WorkerSkillControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_SKILLS = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID SKILL_A1_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID SKILL_B1_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerSkillService workerSkillService() {
            return new WorkerSkillService(null, null) {
                @Override
                public WorkerSkillListResponse getMySkills(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        WorkerSkillResponse a1 = new WorkerSkillResponse(
                                SKILL_A1_ID,
                                UUID.randomUUID(),
                                "Skill A",
                                "Category A",
                                "Description A",
                                "ADVANCED",
                                "VERIFIED",
                                ZonedDateTime.now()
                        );
                        return new WorkerSkillListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        WorkerSkillResponse b1 = new WorkerSkillResponse(
                                SKILL_B1_ID,
                                UUID.randomUUID(),
                                "Skill B",
                                "Category B",
                                "Description B",
                                "BEGINNER",
                                "PENDING",
                                null
                        );
                        return new WorkerSkillListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_SKILLS.toString())) {
                        return new WorkerSkillListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }
            };
        }
    }

    // Test A — Unauthenticated
    @Test
    public void unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/skills"))
                .andExpect(status().isUnauthorized());
    }

    // Test B — Authenticated but not WORKER
    @Test
    public void authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/skills")
                        .with(jwt().jwt(builder -> builder.claim("role", "USER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))))
                .andExpect(status().isForbidden());
    }

    // Test C — Valid WORKER with skills and F — Cross-worker isolation (Only sees own skills)
    @Test
    public void authenticatedWorkerWithSkills_Returns200AndOnlyOwnSkills_IsolationWorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/skills")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills[0].id").value(SKILL_A1_ID.toString()))
                .andExpect(jsonPath("$.skills.length()").value(1));
    }

    @Test
    public void authenticatedWorkerWithSkills_Returns200AndOnlyOwnSkills_IsolationWorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/skills")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills[0].id").value(SKILL_B1_ID.toString()))
                .andExpect(jsonPath("$.skills.length()").value(1));
    }

    // Test D — Valid WORKER with no skills
    @Test
    public void authenticatedWorkerWithNoSkills_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/skills")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_SKILLS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills").isEmpty());
    }

    // Test E — Valid user with no profile
    @Test
    public void authenticatedUserWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/skills")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }
}
