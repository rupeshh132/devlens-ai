package com.devlens.api.dto.lms;

import com.devlens.api.entity.lms.CertificateType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicCertificateVerificationDto {
    private UUID id;
    private boolean verified;
    private String recipientName;
    private String courseTitle;
    private CertificateType certificateType;
    private LocalDateTime issuedAt;
    private String projectTitle;
    private String projectRepoUrl;
    private String projectDeployUrl;
}
