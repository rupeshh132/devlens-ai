package com.devlens.learn.entity;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Entity
@Table(
        name = "learn_daily_challenge_claims",
        uniqueConstraints = @UniqueConstraint(
                name = "uq_daily_challenge_user_date",
                columnNames = {"user_id", "challenge_date"}
        )
)
public class LearnDailyChallengeClaim {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "challenge_date", nullable = false)
    private LocalDate challengeDate;

    @Column(name = "question_id", nullable = false)
    private UUID questionId;

    @Column(name = "selected_option", length = 64)
    private String selectedOption;

    @Column(name = "awarded_xp", nullable = false)
    private Integer awardedXp;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
