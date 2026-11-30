package com.devlens.api.controller.lms;

import com.devlens.api.dto.lms.PublicCertificateVerificationDto;
import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Certificate;
import com.devlens.api.repository.lms.CertificateRepository;
import com.devlens.api.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateRepository certificateRepository;

    @GetMapping
    public ResponseEntity<List<Certificate>> getMyCertificates(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(certificateRepository.findByUserId(userPrincipal.getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Certificate> getCertificateById(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable UUID id) {
        return certificateRepository.findById(id)
                .map(cert -> {
                    boolean isOwner = cert.getUser() != null && cert.getUser().getId().equals(userPrincipal.getId());
                    boolean isAdmin = userPrincipal.getAuthorities().stream()
                            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ADMIN".equals(a.getAuthority()));
                    if (!isOwner && !isAdmin) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).<Certificate>build();
                    }
                    return ResponseEntity.ok(cert);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/verify/{id}")
    public ResponseEntity<PublicCertificateVerificationDto> verifyCertificatePublicly(@PathVariable UUID id) {
        return certificateRepository.findById(id)
                .map(cert -> {
                    User user = cert.getUser();
                    String recipientName = resolvePublicRecipientName(user);
                    return ResponseEntity.ok(PublicCertificateVerificationDto.builder()
                            .id(cert.getId())
                            .verified(true)
                            .recipientName(recipientName)
                            .courseTitle(cert.getCourse() != null ? cert.getCourse().getTitle() : "PrepLens Master Track")
                            .certificateType(cert.getCertificateType())
                            .issuedAt(cert.getIssuedAt())
                            .projectTitle(cert.getProjectTitle())
                            .projectRepoUrl(cert.getProjectRepoUrl())
                            .projectDeployUrl(cert.getProjectDeployUrl())
                            .build());
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private String resolvePublicRecipientName(User user) {
        if (user == null) {
            return "PrepLens Graduate";
        }
        String first = user.getFirstName() != null ? user.getFirstName().trim() : "";
        String last = user.getLastName() != null ? user.getLastName().trim() : "";
        String full = (first + " " + last).trim();
        if (!full.isEmpty() && !full.equalsIgnoreCase(user.getEmail())) {
            return full;
        }
        if (user.getEmail() != null && user.getEmail().contains("@")) {
            return user.getEmail().substring(0, user.getEmail().indexOf('@')).replace('.', ' ').replace('_', ' ');
        }
        return "PrepLens Graduate";
    }
}
