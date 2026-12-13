package com.devlens.api.security;

import com.devlens.api.entity.UserRole;
import com.devlens.learn.entity.LearnTestAttempt;
import com.devlens.learn.repository.LearnTestAttemptRepository;
import com.devlens.learn.security.LearnUserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Batch1BehavioralSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JavaMailSender javaMailSender;

    @MockBean
    private LearnTestAttemptRepository attemptRepository;

    private UserPrincipal devUser(UUID id) {
        return new UserPrincipal(
                id, "dev@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                java.util.Collections.emptyMap()
        );
    }

    private UserPrincipal adminUser(UUID id) {
        return new UserPrincipal(
                id, "admin@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")),
                java.util.Collections.emptyMap()
        );
    }

    private LearnUserPrincipal learnUser(UUID id) {
        return new LearnUserPrincipal(
                id, "student@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_LEARN_USER"))
        );
    }

    @Test
    void regularUserAndLearnUserGet403OnPatchAndDeleteUserById() throws Exception {
        UUID targetId = UUID.randomUUID();

        mockMvc.perform(patch("/api/v1/users/{id}", targetId)
                        .with(user(devUser(UUID.randomUUID())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Hack\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/users/{id}", targetId)
                        .with(user(learnUser(UUID.randomUUID()))))
                .andExpect(status().isForbidden());
    }

    @Test
    void createUserEndpointRequiresAdminRole() throws Exception {
        String payload = "{\"email\":\"newuser@example.com\",\"firstName\":\"New\",\"lastName\":\"User\"}";

        mockMvc.perform(post("/api/v1/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/users")
                        .with(user(devUser(UUID.randomUUID())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/users")
                        .with(user(adminUser(UUID.randomUUID())))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated());
    }

    @Test
    void wrongOwnerGets404OnMockTestAttemptReadSubmitAndReview() throws Exception {
        UUID ownerId = UUID.randomUUID();
        UUID attackerId = UUID.randomUUID();
        UUID attemptId = UUID.randomUUID();

        LearnTestAttempt attempt = new LearnTestAttempt();
        attempt.setId(attemptId);
        attempt.setUserId(ownerId);
        attempt.setMockTestId(UUID.randomUUID());
        attempt.setStatus("IN_PROGRESS");
        attempt.setStartedAt(LocalDateTime.now());

        when(attemptRepository.findById(attemptId)).thenReturn(Optional.of(attempt));

        mockMvc.perform(get("/api/v1/learn/tests/attempt/{attemptId}", attemptId)
                        .with(user(learnUser(attackerId))))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/learn/tests/attempt/{attemptId}/review", attemptId)
                        .with(user(learnUser(attackerId))))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/learn/tests/attempt/{attemptId}/submit", attemptId)
                        .with(user(learnUser(attackerId)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answers\":{}}"))
                .andExpect(status().isNotFound());
    }
}
