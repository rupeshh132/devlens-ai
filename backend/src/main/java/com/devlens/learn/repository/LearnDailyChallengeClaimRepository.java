package com.devlens.learn.repository;

import com.devlens.learn.entity.LearnDailyChallengeClaim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LearnDailyChallengeClaimRepository extends JpaRepository<LearnDailyChallengeClaim, UUID> {

    Optional<LearnDailyChallengeClaim> findByUserIdAndChallengeDate(UUID userId, LocalDate challengeDate);

    @Modifying
    @Query(value = """
            INSERT INTO learn_daily_challenge_claims
                (id, user_id, challenge_date, question_id, selected_option, awarded_xp, created_at)
            VALUES (:id, :userId, :challengeDate, :questionId, :selectedOption, :awardedXp, CURRENT_TIMESTAMP)
            ON CONFLICT (user_id, challenge_date) DO NOTHING
            """, nativeQuery = true)
    int insertIgnoreConflict(@Param("id") UUID id,
                             @Param("userId") UUID userId,
                             @Param("challengeDate") LocalDate challengeDate,
                             @Param("questionId") UUID questionId,
                             @Param("selectedOption") String selectedOption,
                             @Param("awardedXp") int awardedXp);
}
