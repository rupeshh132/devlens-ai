package com.devlens.learn.repository;

import com.devlens.learn.entity.LearnDailyChallenge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.UUID;

@Repository
public interface LearnDailyChallengeRepository extends JpaRepository<LearnDailyChallenge, LocalDate> {

    @Modifying
    @Query(value = """
            INSERT INTO learn_daily_challenges (challenge_date, question_id, created_at)
            VALUES (:challengeDate, :questionId, CURRENT_TIMESTAMP)
            ON CONFLICT (challenge_date) DO NOTHING
            """, nativeQuery = true)
    int insertIgnoreConflict(@Param("challengeDate") LocalDate challengeDate,
                             @Param("questionId") UUID questionId);
}
