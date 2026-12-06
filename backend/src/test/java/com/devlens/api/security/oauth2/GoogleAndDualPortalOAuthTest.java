package com.devlens.api.security.oauth2;

import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.security.UserPrincipal;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.security.LearnUserPrincipal;
import com.devlens.learn.service.LearnAuthService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Collections;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GoogleAndDualPortalOAuthTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private LearnAuthService learnAuthService;

    @AfterEach
    void cleanupRequestContext() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void provisionsDeveloperUserFromGoogleAttributes() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie(OAuthPortalContextFilter.PORTAL_COOKIE, "dev"));
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        when(userRepository.findByEmailAndStatusNot("dev@gmail.com", UserStatus.DELETED))
                .thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        OAuthUserProvisioningService service = new OAuthUserProvisioningService(
                userRepository, new GitHubUserMapper(), learnAuthService
        );

        OAuth2User principal = service.provisionUser(
                "google",
                Map.of(
                        "sub", "123456",
                        "email", "Dev@gmail.com",
                        "given_name", "Rupesh",
                        "family_name", "Vishwakarma"
                ),
                null,
                null
        );

        assertInstanceOf(UserPrincipal.class, principal);
        UserPrincipal devPrincipal = (UserPrincipal) principal;
        assertEquals("dev@gmail.com", devPrincipal.getEmail());
        assertEquals("Rupesh", ((User) devPrincipalToVerify(userRepository)).getFirstName());
        verify(learnAuthService, never()).loginOrRegisterWithOAuth(any(), any(), any(), any());
    }

    private Object devPrincipalToVerify(UserRepository repo) {
        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(repo).saveAndFlush(captor.capture());
        assertEquals(UserRole.USER, captor.getValue().getRole());
        return captor.getValue();
    }

    @Test
    void provisionsLearnStudentFromGoogleWhenPortalIsLearn() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(
                new Cookie(OAuthPortalContextFilter.PORTAL_COOKIE, "learn"),
                new Cookie(OAuthPortalContextFilter.GOAL_COOKIE, "NEET%20UG"),
                new Cookie(OAuthPortalContextFilter.REF_COOKIE, "REF99")
        );
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        LearnUser savedLearn = new LearnUser();
        savedLearn.setId(UUID.randomUUID());
        savedLearn.setEmail("student@gmail.com");
        savedLearn.setPasswordHash("encoded");
        savedLearn.setFullName("Anmol Sharma");
        savedLearn.setExamGoal("NEET UG");

        when(learnAuthService.loginOrRegisterWithOAuth("student@gmail.com", "Anmol Sharma", "NEET UG", "REF99"))
                .thenReturn(savedLearn);

        OAuthUserProvisioningService service = new OAuthUserProvisioningService(
                userRepository, new GitHubUserMapper(), learnAuthService
        );

        OAuth2User principal = service.provisionUser(
                "google",
                Map.of(
                        "email", "student@gmail.com",
                        "given_name", "Anmol",
                        "family_name", "Sharma"
                ),
                null,
                null
        );

        assertInstanceOf(LearnUserPrincipal.class, principal);
        assertEquals(savedLearn.getId().toString(), principal.getName());
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void retainsGitHubFallbackMapping() {
        when(userRepository.findByEmailAndStatusNot("octocat@users.noreply.github.com", UserStatus.DELETED))
                .thenReturn(Optional.empty());
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        OAuthUserProvisioningService provisioning = new OAuthUserProvisioningService(
                userRepository, new GitHubUserMapper(), learnAuthService
        );
        OAuth2UserService legacyService = new OAuth2UserService(provisioning);

        OAuth2User ghUser = new DefaultOAuth2User(
                Collections.emptyList(),
                Map.of("login", "octocat", "name", "Octo Cat"),
                "login"
        );
        OAuth2User result = legacyService.processOAuth2User(ghUser);

        assertInstanceOf(UserPrincipal.class, result);
        assertEquals("octocat@users.noreply.github.com", ((UserPrincipal) result).getEmail());
    }
}
