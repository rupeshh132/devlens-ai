package com.devlens.learn.repository;

import com.devlens.learn.entity.LearnUser;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LearnUserRepository extends JpaRepository<LearnUser, UUID> {
    
    Optional<LearnUser> findByEmailAndIsActiveTrue(String email);
    
    boolean existsByEmail(String email);

    Optional<LearnUser> findByReferralCodeIgnoreCase(String referralCode);

    java.util.List<LearnUser> findByReferredBy(UUID referredBy);

    @Modifying
    @Query("""
            UPDATE LearnUser u
               SET u.activeSessionStartedAt = :now,
                   u.lastSessionPingAt = :now
             WHERE u.id = :userId
            """)
    int startFocusSession(@Param("userId") UUID userId, @Param("now") LocalDateTime now);

    @Modifying
    @Query("""
            UPDATE LearnUser u
               SET u.activeSessionStartedAt = CASE
                       WHEN u.activeSessionStartedAt IS NULL OR u.lastSessionPingAt < :staleCutoff THEN :now
                       ELSE u.activeSessionStartedAt
                   END,
                   u.lastSessionPingAt = :now
             WHERE u.id = :userId
               AND (u.lastSessionPingAt IS NULL OR u.lastSessionPingAt < :throttleCutoff)
            """)
    int throttledSessionPing(@Param("userId") UUID userId,
                             @Param("now") LocalDateTime now,
                             @Param("staleCutoff") LocalDateTime staleCutoff,
                             @Param("throttleCutoff") LocalDateTime throttleCutoff);

    @Modifying
    @Query("UPDATE LearnUser u SET u.activeSessionStartedAt = null, u.lastSessionPingAt = null WHERE u.id = :userId")
    int clearFocusSession(@Param("userId") UUID userId);
}
