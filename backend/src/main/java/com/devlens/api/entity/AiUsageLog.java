package com.devlens.api.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_usage_logs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiUsageLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "feature", nullable = false, length = 100)
    private String feature;

    @Column(name = "model", nullable = false, length = 120)
    private String model;

    @Builder.Default
    @Column(name = "prompt_tokens", nullable = false)
    private Integer promptTokens = 0;

    @Builder.Default
    @Column(name = "completion_tokens", nullable = false)
    private Integer completionTokens = 0;

    @Builder.Default
    @Column(name = "cached_tokens", nullable = false)
    private Integer cachedTokens = 0;

    @Builder.Default
    @Column(name = "total_tokens", nullable = false)
    private Integer totalTokens = 0;

    @Builder.Default
    @Column(name = "estimated_cost_usd", nullable = false, precision = 12, scale = 6)
    private BigDecimal estimatedCostUsd = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "estimated_cost_inr", nullable = false, precision = 12, scale = 4)
    private BigDecimal estimatedCostInr = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "latency_ms", nullable = false)
    private Long latencyMs = 0L;

    @Builder.Default
    @Column(name = "cache_hit", nullable = false)
    private Boolean cacheHit = false;

    @Builder.Default
    @Column(name = "status", nullable = false, length = 32)
    private String status = "SUCCESS";

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
