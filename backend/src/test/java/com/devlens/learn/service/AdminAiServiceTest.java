package com.devlens.learn.service;

import com.devlens.api.repository.AiUsageLogRepository;
import com.devlens.api.service.AiCostGovernanceService;
import com.devlens.learn.dto.AdminAiStatsDto;
import com.devlens.learn.dto.AdminSettingsUpdateDto;
import com.devlens.learn.repository.LearnAiDoubtRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminAiServiceTest {

    @Mock private LearnAiDoubtRepository learnAiDoubtRepository;
    @Mock private SystemSettingsService systemSettingsService;
    @Mock private AiUsageLogRepository aiUsageLogRepository;

    @Test
    void returnsCombinedDoubtAndPlatformCostStatsResiliently() {
        AdminAiService service = new AdminAiService(learnAiDoubtRepository, systemSettingsService);
        AiCostGovernanceService governance = new AiCostGovernanceService(aiUsageLogRepository, systemSettingsService, 10.0);
        ReflectionTestUtils.setField(service, "aiUsageLogRepository", aiUsageLogRepository);
        ReflectionTestUtils.setField(service, "aiCostGovernanceService", governance);

        when(learnAiDoubtRepository.count()).thenReturn(10L);
        when(learnAiDoubtRepository.countByCreatedAtAfter(any())).thenReturn(2L);
        when(learnAiDoubtRepository.sumPromptTokens()).thenReturn(2000L);
        when(learnAiDoubtRepository.sumCompletionTokens()).thenReturn(1000L);
        when(learnAiDoubtRepository.sumTotalTokens()).thenReturn(3000L);
        when(learnAiDoubtRepository.sumEstimatedCostUsd()).thenReturn(new BigDecimal("0.0120"));
        when(learnAiDoubtRepository.sumEstimatedCostInr()).thenReturn(new BigDecimal("1.04"));
        when(learnAiDoubtRepository.averageLatencyMs()).thenReturn(450.0);
        when(learnAiDoubtRepository.countByStatus("SUCCESS")).thenReturn(9L);
        when(learnAiDoubtRepository.getTopTopics()).thenReturn(List.of());
        when(learnAiDoubtRepository.getModelBreakdown()).thenReturn(List.of());
        when(learnAiDoubtRepository.findDistinctTopics()).thenReturn(List.of("Electricity"));

        when(systemSettingsService.getBooleanSetting("ai_emergency_killswitch", false)).thenReturn(false);
        when(systemSettingsService.getIntSetting("free_doubts_daily_limit", 5)).thenReturn(5);
        when(systemSettingsService.getIntSetting("pro_doubts_daily_limit", 100)).thenReturn(100);
        when(systemSettingsService.getIntSetting("daily_xp_cap", 1000)).thenReturn(1500);
        when(systemSettingsService.getSetting(AiCostGovernanceService.SETTING_DAILY_BUDGET_USD, "10.0")).thenReturn("10.0");

        when(aiUsageLogRepository.sumTotalCostUsd()).thenReturn(new BigDecimal("0.0500"));
        when(aiUsageLogRepository.sumCostUsdSince(any())).thenReturn(new BigDecimal("0.0100"));
        when(aiUsageLogRepository.count()).thenReturn(8L);
        when(aiUsageLogRepository.countByCacheHitTrue()).thenReturn(2L);
        when(aiUsageLogRepository.sumSavedTokens()).thenReturn(1400L);
        when(aiUsageLogRepository.getFeatureCostBreakdown()).thenReturn(List.of());

        AdminAiStatsDto dto = service.getTelemetryStats();

        assertEquals(10L, dto.getTotalQueries());
        assertEquals(1500, dto.getDailyXpCap());
        assertEquals(0.05, dto.getPlatformTotalCostUsd(), 1e-6);
        assertEquals(25.0, dto.getCacheHitRatePercent(), 1e-6);
        assertEquals(1400L, dto.getSavedTokensFromCache());
    }

    @Test
    void degradesGracefullyWhenUsageLedgerTableUnavailable() {
        AdminAiService service = new AdminAiService(learnAiDoubtRepository, systemSettingsService);
        ReflectionTestUtils.setField(service, "aiUsageLogRepository", aiUsageLogRepository);

        when(learnAiDoubtRepository.count()).thenReturn(4L);
        when(learnAiDoubtRepository.sumEstimatedCostUsd()).thenReturn(new BigDecimal("0.0040"));
        when(learnAiDoubtRepository.averageLatencyMs()).thenReturn(null);
        when(aiUsageLogRepository.sumTotalCostUsd()).thenThrow(new RuntimeException("relation ai_usage_logs does not exist"));

        AdminAiStatsDto dto = service.getTelemetryStats();

        assertEquals(4L, dto.getTotalQueries());
        assertEquals(0.0, dto.getAvgLatencyMs(), 1e-6);
        assertEquals(0.0040, dto.getPlatformTotalCostUsd(), 1e-6);
    }

    @Test
    void updatesDailyBudgetAndXpCapSettings() {
        AdminAiService service = new AdminAiService(learnAiDoubtRepository, systemSettingsService);
        AdminSettingsUpdateDto dto = AdminSettingsUpdateDto.builder()
                .freeDoubtsDailyLimit(8)
                .proDoubtsDailyLimit(150)
                .dailyXpCap(2000)
                .aiDailyBudgetUsd(15.5)
                .build();

        service.updateSystemSettings(dto);

        verify(systemSettingsService).updateSetting("free_doubts_daily_limit", "8");
        verify(systemSettingsService).updateSetting("pro_doubts_daily_limit", "150");
        verify(systemSettingsService).updateSetting("daily_xp_cap", "2000");
        verify(systemSettingsService).updateSetting(AiCostGovernanceService.SETTING_DAILY_BUDGET_USD, "15.5");
    }
}
