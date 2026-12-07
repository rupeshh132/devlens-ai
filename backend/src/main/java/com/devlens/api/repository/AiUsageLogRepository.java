package com.devlens.api.repository;

import com.devlens.api.entity.AiUsageLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface AiUsageLogRepository extends JpaRepository<AiUsageLog, UUID> {

    interface FeatureCostProjection {
        String getFeature();
        Long getCalls();
        Long getCacheHits();
        Long getTotalTokens();
        BigDecimal getCostUsd();
    }

    @Query("SELECT coalesce(sum(a.estimatedCostUsd), 0) FROM AiUsageLog a")
    BigDecimal sumTotalCostUsd();

    @Query("SELECT coalesce(sum(a.estimatedCostUsd), 0) FROM AiUsageLog a WHERE a.createdAt >= :since")
    BigDecimal sumCostUsdSince(@Param("since") LocalDateTime since);

    @Query("SELECT coalesce(sum(a.totalTokens), 0) FROM AiUsageLog a WHERE a.cacheHit = false")
    Long sumBilledTokens();

    @Query("SELECT coalesce(sum(a.totalTokens), 0) FROM AiUsageLog a WHERE a.cacheHit = true")
    Long sumSavedTokens();

    long countByCacheHitTrue();

    @Query("SELECT a.feature AS feature, COUNT(a) AS calls, " +
           "SUM(CASE WHEN a.cacheHit = true THEN 1 ELSE 0 END) AS cacheHits, " +
           "COALESCE(SUM(CASE WHEN a.cacheHit = false THEN a.totalTokens ELSE 0 END), 0) AS totalTokens, " +
           "COALESCE(SUM(a.estimatedCostUsd), 0) AS costUsd " +
           "FROM AiUsageLog a GROUP BY a.feature ORDER BY SUM(a.estimatedCostUsd) DESC, COUNT(a) DESC")
    List<FeatureCostProjection> getFeatureCostBreakdown();
}
