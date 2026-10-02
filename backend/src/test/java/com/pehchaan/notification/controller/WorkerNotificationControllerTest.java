package com.pehchaan.notification.controller;

import com.pehchaan.config.SecurityConfig;
import com.pehchaan.notification.dto.NotificationListResponse;
import com.pehchaan.notification.dto.NotificationResponse;
import com.pehchaan.notification.service.WorkerNotificationService;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.web.servlet.MockMvc;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest({WorkerNotificationController.class, SecurityConfig.class})
@Import(WorkerNotificationControllerTest.TestConfig.class)
public class WorkerNotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    private static final UUID WORKER_A_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID WORKER_B_USER_ID = UUID.fromString("00000000-0000-0000-0000-00000000000b");
    private static final UUID USER_WITH_NO_NOTIFS = UUID.fromString("00000000-0000-0000-0000-00000000000c");

    private static final UUID NOTIFICATION_A_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID NOTIFICATION_B_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @TestConfiguration
    static class TestConfig {
        @Bean
        @Primary
        public WorkerNotificationService workerNotificationService() {
            return new WorkerNotificationService(null, null) {
                @Override
                public NotificationListResponse getMyNotifications(String auth0UserId) {
                    if (auth0UserId.equals(WORKER_A_USER_ID.toString())) {
                        NotificationResponse a1 = new NotificationResponse(
                                NOTIFICATION_A_ID, "WAGE_UPDATE", "Wage payment received",
                                "Your wage payment for the latest period has been marked as paid.",
                                "HIGH", false, "/wages", OffsetDateTime.now()
                        );
                        return new NotificationListResponse(List.of(a1));
                    }
                    if (auth0UserId.equals(WORKER_B_USER_ID.toString())) {
                        NotificationResponse b1 = new NotificationResponse(
                                NOTIFICATION_B_ID, "SYSTEM", "System maintenance",
                                "Scheduled maintenance",
                                "NORMAL", false, null, OffsetDateTime.now()
                        );
                        return new NotificationListResponse(List.of(b1));
                    }
                    if (auth0UserId.equals(USER_WITH_NO_NOTIFS.toString())) {
                        return new NotificationListResponse(List.of());
                    }
                    throw new WorkerNotFoundException("Worker not found");
                }
            };
        }
    }

    @Test
    public void testA_unauthenticatedRequest_Returns401() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/notifications"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    public void testB_authenticatedUserWithoutWorkerAuthority_Returns403() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/notifications")
                        .with(jwt().jwt(builder -> builder.claim("role", "CONTRACTOR"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_CONTRACTOR"))))
                .andExpect(status().isForbidden());
    }

    @Test
    public void testC_authenticatedWorkerWithNotifications_Returns200AndOnlyOwnNotifications_WorkerA() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/notifications")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_A_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notifications[0].id").value(NOTIFICATION_A_ID.toString()))
                .andExpect(jsonPath("$.notifications.length()").value(1))
                .andExpect(jsonPath("$.notifications[0].userId").doesNotExist()) // Test G - DTO Boundary
                .andExpect(jsonPath("$.notifications[0].workerId").doesNotExist()); // Test G - DTO Boundary
    }

    @Test
    public void testF_crossWorkerIsolation_WorkerB() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/notifications")
                        .with(jwt().jwt(builder -> builder.subject(WORKER_B_USER_ID.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notifications[0].id").value(NOTIFICATION_B_ID.toString()))
                .andExpect(jsonPath("$.notifications.length()").value(1));
    }

    @Test
    public void testD_authenticatedWorkerWithNoNotifications_Returns200Empty() throws Exception {
        mockMvc.perform(get("/api/v1/workers/me/notifications")
                        .with(jwt().jwt(builder -> builder.subject(USER_WITH_NO_NOTIFS.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notifications").isEmpty());
    }

    @Test
    public void testE_authenticatedUserWithoutProfile_Returns404() throws Exception {
        UUID unknownId = UUID.randomUUID();
        mockMvc.perform(get("/api/v1/workers/me/notifications")
                        .with(jwt().jwt(builder -> builder.subject(unknownId.toString()).claim("role", "WORKER"))
                                .authorities(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_WORKER"))))
                .andExpect(status().isNotFound());
    }
}
