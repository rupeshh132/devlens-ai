package com.devlens.api.security;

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

import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleSeparationProofTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JavaMailSender javaMailSender;

    private UserPrincipal devUser() {
        return new UserPrincipal(
                UUID.randomUUID(), "dev@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Collections.emptyMap()
        );
    }

    private UserPrincipal adminUser() {
        return new UserPrincipal(
                UUID.randomUUID(), "admin@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")),
                Collections.emptyMap()
        );
    }

    private LearnUserPrincipal learnUser() {
        return new LearnUserPrincipal(
                UUID.randomUUID(), "student@example.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_LEARN_USER"))
        );
    }

    @Test
    void learnUserGets403OnDevLensEndpointsAndUserGets403OnLearnEndpoints() throws Exception {
        // Anonymous -> 401
        mockMvc.perform(get("/api/v1/repositories")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/learn/locker")).andExpect(status().isUnauthorized());

        // LEARN_USER on DevLens endpoints -> 403
        mockMvc.perform(get("/api/v1/repositories").with(user(learnUser())))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/resumes/me").with(user(learnUser())))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/dashboard").with(user(learnUser())))
                .andExpect(status().isForbidden());

        // USER on Learn endpoints -> 403
        mockMvc.perform(get("/api/v1/learn/locker").with(user(devUser())))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/learn/promo/validate").param("code", "TEST").with(user(devUser())))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/learn/analytics/session/start")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sessionType\":\"FOCUS_TIMER\"}")
                        .with(user(devUser())))
                .andExpect(status().isForbidden());

        // Proper roles are allowed (not 401/403)
        mockMvc.perform(get("/api/v1/repositories").with(user(devUser())))
                .andExpect(status().is(not(403)));
        mockMvc.perform(get("/api/v1/learn/locker").with(user(learnUser())))
                .andExpect(status().is(not(403)));
        mockMvc.perform(get("/api/v1/admin/stats").with(user(adminUser())))
                .andExpect(status().is(not(403)));
    }
}
