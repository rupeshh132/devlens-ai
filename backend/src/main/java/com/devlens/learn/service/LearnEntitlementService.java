package com.devlens.learn.service;

import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.security.LearnUserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LearnEntitlementService {

    public enum ViewerAccess {
        ADMIN,
        ENTITLED,
        UNENTITLED
    }

    private final LearnUserRepository userRepository;

    public ViewerAccess resolveAccess(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return ViewerAccess.UNENTITLED;
        }
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (isAdmin) {
            return ViewerAccess.ADMIN;
        }
        if (authentication.getPrincipal() instanceof LearnUserPrincipal lp) {
            boolean paid = userRepository.findById(lp.getId())
                    .map(LearnUser::isPaidUser)
                    .orElse(false);
            return paid ? ViewerAccess.ENTITLED : ViewerAccess.UNENTITLED;
        }
        return ViewerAccess.UNENTITLED;
    }
}
