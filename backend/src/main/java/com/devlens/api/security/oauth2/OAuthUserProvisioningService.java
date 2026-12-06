package com.devlens.api.security.oauth2;

import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.security.UserPrincipal;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.security.LearnUserPrincipal;
import com.devlens.learn.service.LearnAuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Map;
import java.util.Optional;

/**
 * Shared provider-aware (Google + GitHub) and portal-aware (Developer + Learn Student)
 * OAuth2 / OIDC user provisioning service.
 */
@Service
public class OAuthUserProvisioningService {

    private final UserRepository userRepository;
    private final GitHubUserMapper gitHubUserMapper;
    private final LearnAuthService learnAuthService;

    public OAuthUserProvisioningService(
            UserRepository userRepository,
            GitHubUserMapper gitHubUserMapper,
            @Lazy LearnAuthService learnAuthService
    ) {
        this.userRepository = userRepository;
        this.gitHubUserMapper = gitHubUserMapper;
        this.learnAuthService = learnAuthService;
    }

    @Transactional
    public OAuth2User provisionUser(
            String registrationId,
            Map<String, Object> attributes,
            OidcIdToken idToken,
            OidcUserInfo userInfo
    ) {
        HttpServletRequest currentRequest = resolveCurrentRequest();
        String portal = OAuthPortalContextFilter.readPortal(currentRequest);
        String goal = OAuthPortalContextFilter.readGoal(currentRequest);
        String referralCode = OAuthPortalContextFilter.readReferralCode(currentRequest);

        User mapped = extractNormalizedUser(registrationId, attributes);

        if ("learn".equals(portal)) {
            try {
                String fullName = (mapped.getFirstName() + " " + mapped.getLastName()).trim();
                LearnUser learnUser = learnAuthService.loginOrRegisterWithOAuth(
                        mapped.getEmail(),
                        fullName,
                        goal,
                        referralCode
                );
                return LearnUserPrincipal.create(learnUser, attributes, idToken, userInfo);
            } catch (Exception ex) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("learn_oauth_failed", ex.getMessage(), null),
                        ex.getMessage(),
                        ex
                );
            }
        }

        Optional<User> existingOpt = userRepository.findByEmailAndStatusNot(mapped.getEmail(), UserStatus.DELETED);
        User user;
        if (existingOpt.isPresent()) {
            user = existingOpt.get();
            if (user.getStatus() == UserStatus.SUSPENDED) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("account_suspended", "Account has been suspended by administration.", null),
                        "Account has been suspended by administration."
                );
            }
            if (mapped.getFirstName() != null && !mapped.getFirstName().isBlank()) {
                user.setFirstName(mapped.getFirstName());
            }
            if (mapped.getLastName() != null) {
                user.setLastName(mapped.getLastName());
            }
            user = userRepository.saveAndFlush(user);
        } else {
            user = userRepository.saveAndFlush(mapped);
        }

        return UserPrincipal.create(user, attributes, idToken, userInfo);
    }

    private User extractNormalizedUser(String registrationId, Map<String, Object> attributes) {
        if ("google".equalsIgnoreCase(registrationId)) {
            String rawEmail = attributes.get("email") instanceof String s ? s.trim().toLowerCase() : null;
            if (rawEmail == null || rawEmail.isBlank()) {
                throw new OAuth2AuthenticationException(
                        new OAuth2Error("email_not_found", "Google did not return an email address.", null),
                        "Google did not return an email address."
                );
            }

            String givenName = attributes.get("given_name") instanceof String s ? s.trim() : "";
            String familyName = attributes.get("family_name") instanceof String s ? s.trim() : "";
            String fullName = attributes.get("name") instanceof String s ? s.trim() : "";

            if (givenName.isBlank() && !fullName.isBlank()) {
                String[] parts = fullName.split("\\s+", 2);
                givenName = parts[0];
                if (familyName.isBlank() && parts.length > 1) {
                    familyName = parts[1];
                }
            }
            if (givenName.isBlank()) {
                givenName = rawEmail.split("@")[0];
            }

            return User.builder()
                    .email(rawEmail)
                    .firstName(givenName)
                    .lastName(familyName)
                    .role(UserRole.USER)
                    .status(UserStatus.ACTIVE)
                    .build();
        }

        String nameAttrKey = attributes.containsKey("login") ? "login" : "email";
        OAuth2User oauth2Wrapper = new DefaultOAuth2User(java.util.Collections.emptyList(), attributes, nameAttrKey);
        return gitHubUserMapper.mapToUser(oauth2Wrapper);
    }

    private HttpServletRequest resolveCurrentRequest() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        return attrs != null ? attrs.getRequest() : null;
    }
}
