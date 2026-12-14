package com.devlens.api.repository;

import com.devlens.api.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {
    Optional<OtpVerification> findTopByEmailAndConsumedFalseOrderByCreatedAtDesc(String email);

    Optional<OtpVerification> findTopByEmailAndOtpCodeAndConsumedFalseOrderByCreatedAtDesc(String email, String otpCode);

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    long countByEmailAndCreatedAtBetween(String email, LocalDateTime start, LocalDateTime end);

    long countByClientIpAndCreatedAtBetween(String clientIp, LocalDateTime start, LocalDateTime end);

    @Modifying
    @Transactional
    @Query("UPDATE OtpVerification o SET o.consumed = true WHERE o.email = :email AND o.consumed = false")
    int markConsumedByEmail(@Param("email") String email);

    @Modifying
    @Transactional
    @Query("UPDATE OtpVerification o SET o.clientIp = NULL WHERE o.clientIp IS NOT NULL AND o.createdAt < :cutoff")
    int scrubClientIpOlderThan(@Param("cutoff") LocalDateTime cutoff);

    @Modifying
    @Transactional
    @Query("DELETE FROM OtpVerification o WHERE o.createdAt < :cutoff AND (o.consumed = true OR o.expiresAt < :now)")
    int deleteOldConsumedOrExpired(@Param("cutoff") LocalDateTime cutoff, @Param("now") LocalDateTime now);

    @Modifying
    @Transactional
    void deleteByEmail(String email);
}
