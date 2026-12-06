package com.devlens.api.repository;

import com.devlens.api.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {
    Optional<OtpVerification> findTopByEmailOrderByCreatedAtDesc(String email);

    Optional<OtpVerification> findTopByEmailAndOtpCodeOrderByCreatedAtDesc(String email, String otpCode);

    @Modifying
    @Transactional
    void deleteByEmail(String email);
}
