package com.devlens.api.service;

import com.devlens.api.entity.AiUsageLog;
import com.devlens.api.exception.AiRateLimitException;
import com.devlens.api.repository.AiUsageLogRepository;
import com.devlens.learn.service.SystemSettingsService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Central AI Cost Engineering controller:
 * 1. Tiered model pricing & USD/INR cost estimation
 * 2. Smart task-based model routing + automatic down-tiering under budget pressure
 * 3. Bounded LRU + TTL exact response cache for repeat queries/digests
 * 4. Hard daily USD spend circuit breaker (pause-and-fallback instead of runaway spend)
 * 5. Unified feature-level AI usage ledger
 */
@Slf4j
@Service
public class AiCostGovernanceService {

    public static final double USD_TO_INR_RATE = 86.5;
    public static final double DEFAULT_DAILY_BUDGET_USD = 10.00;
    public static final String SETTING_DAILY_BUDGET_USD = "ai_daily_budget_usd";
    private static final int MAX_CACHE_ENTRIES = 1000;

    private static final Pattern DEEP_REASONING_PATTERN = Pattern.compile(
            "(?i)\\b(derive|derivation|prove|numerical|calculate|mechanism|compare|difference between|step by step|diagram|code|equation|balance the|integrate|differentiate|jee|neet)\\b"
    );

    public record CachedAiResponse(String content, String model, int savedTokensEstimate, long expiresAtMillis) {
        public boolean isExpired(long nowMillis) {
            return nowMillis > expiresAtMillis;
        }
    }

    private final AiUsageLogRepository aiUsageLogRepository;
    private final SystemSettingsService systemSettingsService;
    private final double configuredDefaultBudgetUsd;
    private final Clock clock;

    private final Map<String, CachedAiResponse> responseCache = new LinkedHashMap<>(128, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, CachedAiResponse> eldest) {
            return size() > MAX_CACHE_ENTRIES;
        }
    };

    private LocalDate trackedDate = LocalDate.now();
    private double inMemoryTodaySpendUsd = 0.0;
    private boolean seededTodayFromDb = false;

    public AiCostGovernanceService() {
        this(null, null, DEFAULT_DAILY_BUDGET_USD, Clock.systemUTC());
    }

    AiCostGovernanceService(Clock clock) {
        this(null, null, DEFAULT_DAILY_BUDGET_USD, clock);
    }

    @Autowired
    public AiCostGovernanceService(
            @Autowired(required = false) AiUsageLogRepository aiUsageLogRepository,
            @Autowired(required = false) SystemSettingsService systemSettingsService,
            @Value("${ai.cost.daily-budget-usd:10.00}") double configuredDefaultBudgetUsd) {
        this(aiUsageLogRepository, systemSettingsService, configuredDefaultBudgetUsd, Clock.systemUTC());
    }

    private AiCostGovernanceService(
            AiUsageLogRepository aiUsageLogRepository,
            SystemSettingsService systemSettingsService,
            double configuredDefaultBudgetUsd,
            Clock clock) {
        this.aiUsageLogRepository = aiUsageLogRepository;
        this.systemSettingsService = systemSettingsService;
        this.configuredDefaultBudgetUsd = configuredDefaultBudgetUsd;
        this.clock = clock != null ? clock : Clock.systemUTC();
    }

    // ─── 1. Tiered Pricing & Cost Calculation ────────────────────────────────

    private static final Pattern FAST_SIZE_PATTERN = Pattern.compile(".*(?<![0-9])(20b|8b|7b|3b)(?![0-9]).*");

    public boolean isFastTierModel(String model) {
        if (model == null) return false;
        String m = model.toLowerCase();
        return FAST_SIZE_PATTERN.matcher(m).matches()
                || m.contains("instant")
                || m.contains("flash")
                || m.contains("mini")
                || m.contains("haiku");
    }

    public double estimateCostUsd(String model, int promptTokens, int completionTokens, int cachedPromptTokens) {
        int safePrompt = Math.max(0, promptTokens);
        int safeCompletion = Math.max(0, completionTokens);
        int safeCached = Math.max(0, Math.min(safePrompt, cachedPromptTokens));
        int uncachedPrompt = safePrompt - safeCached;

        boolean fast = isFastTierModel(model);
        double inputPer1M = fast ? 0.075 : 0.15;
        double cachedInputPer1M = fast ? 0.0375 : 0.075;
        double outputPer1M = fast ? 0.30 : 0.60;

        return (uncachedPrompt * inputPer1M
                + safeCached * cachedInputPer1M
                + safeCompletion * outputPer1M) / 1_000_000.0;
    }

    public double estimateCostUsd(String model, int promptTokens, int completionTokens) {
        return estimateCostUsd(model, promptTokens, completionTokens, 0);
    }

    public double usdToInr(double usd) {
        return usd * USD_TO_INR_RATE;
    }

    // ─── 2. Smart Model Routing ──────────────────────────────────────────────

    public String selectDoubtModel(String topic, String question) {
        if (isUnderBudgetPressure()) {
            return GroqClientService.FAST_MODEL;
        }
        String normalized = question == null ? "" : question.trim();
        boolean complex = normalized.length() >= 280
                || DEEP_REASONING_PATTERN.matcher(normalized).find();
        return complex ? GroqClientService.HEAVY_MODEL : GroqClientService.FAST_MODEL;
    }

    public String effectiveModel(String requestedModel) {
        if (isUnderBudgetPressure() && requestedModel != null && !isFastTierModel(requestedModel)) {
            log.info("AI budget pressure (>80% daily cap): down-tiering request from [{}] to [{}]",
                    requestedModel, GroqClientService.FAST_MODEL);
            return GroqClientService.FAST_MODEL;
        }
        return requestedModel;
    }

    public boolean isUnderBudgetPressure() {
        double budget = getDailyBudgetUsd();
        if (budget <= 0) return false;
        return getTodaySpendUsd() >= (budget * 0.80);
    }

    // ─── 3. Hard Daily USD Budget Guardrail ──────────────────────────────────

    public double getDailyBudgetUsd() {
        if (systemSettingsService != null) {
            String val = systemSettingsService.getSetting(SETTING_DAILY_BUDGET_USD, String.valueOf(configuredDefaultBudgetUsd));
            try {
                return Double.parseDouble(val.trim());
            } catch (NumberFormatException ignored) {
                return configuredDefaultBudgetUsd;
            }
        }
        return configuredDefaultBudgetUsd;
    }

    public synchronized double getTodaySpendUsd() {
        LocalDate today = LocalDate.now();
        if (!today.equals(trackedDate)) {
            trackedDate = today;
            inMemoryTodaySpendUsd = 0.0;
            seededTodayFromDb = false;
        }
        if (!seededTodayFromDb && aiUsageLogRepository != null) {
            try {
                BigDecimal dbSum = aiUsageLogRepository.sumCostUsdSince(today.atStartOfDay());
                if (dbSum != null) {
                    inMemoryTodaySpendUsd = Math.max(inMemoryTodaySpendUsd, dbSum.doubleValue());
                }
                seededTodayFromDb = true;
            } catch (Exception e) {
                log.debug("Unable to seed daily AI spend from DB: {}", e.getMessage());
            }
        }
        return inMemoryTodaySpendUsd;
    }

    public void checkDailyBudgetOrThrow(String feature) {
        double budget = getDailyBudgetUsd();
        if (budget <= 0) return;

        double spent = getTodaySpendUsd();
        if (spent >= budget) {
            log.error("[AI_BUDGET_EXCEEDED] Daily AI cost budget cap exceeded (${} / ${}) blocking live call for [{}]",
                    String.format("%.4f", spent), String.format("%.2f", budget), feature);
            throw new AiRateLimitException("Daily AI cost budget reached. Please try again later.");
        }
    }

    // ─── 4. Bounded LRU + TTL Response Cache ─────────────────────────────────

    public String buildCacheKey(String feature, String model, String rawPayload) {
        String safeFeature = feature == null ? "generic" : feature.trim().toLowerCase();
        String safeModel = model == null ? "default" : model.trim().toLowerCase();
        String normalizedPayload = rawPayload == null ? "" : rawPayload.trim().replaceAll("\\s+", " ");
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest((safeFeature + "|" + safeModel + "|" + normalizedPayload).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            return safeFeature + "|" + safeModel + "|" + normalizedPayload.hashCode();
        }
    }

    public Optional<CachedAiResponse> getCachedResponse(String cacheKey) {
        if (cacheKey == null || cacheKey.isBlank()) return Optional.empty();
        long now = clock.millis();
        synchronized (responseCache) {
            CachedAiResponse entry = responseCache.get(cacheKey);
            if (entry == null) return Optional.empty();
            if (entry.isExpired(now)) {
                responseCache.remove(cacheKey);
                return Optional.empty();
            }
            return Optional.of(entry);
        }
    }

    public void putCachedResponse(String cacheKey, String content, String model, int totalTokens, Duration ttl) {
        if (cacheKey == null || cacheKey.isBlank() || content == null || content.isBlank()) return;
        long expiresAt = clock.millis() + (ttl != null ? ttl.toMillis() : Duration.ofHours(2).toMillis());
        synchronized (responseCache) {
            responseCache.put(cacheKey, new CachedAiResponse(content, model, Math.max(0, totalTokens), expiresAt));
        }
    }

    // ─── 5. Unified Cost Telemetry Ledger ────────────────────────────────────

    public double recordLiveCall(String feature, String model, int promptTokens, int completionTokens,
                                 int cachedTokens, int totalTokens, long latencyMs) {
        double costUsd = estimateCostUsd(model, promptTokens, completionTokens, cachedTokens);
        double costInr = usdToInr(costUsd);
        addSpendInMemory(costUsd);

        persistUsageLog(AiUsageLog.builder()
                .feature(normalizeFeature(feature))
                .model(model != null ? model : "unknown")
                .promptTokens(Math.max(0, promptTokens))
                .completionTokens(Math.max(0, completionTokens))
                .cachedTokens(Math.max(0, cachedTokens))
                .totalTokens(Math.max(0, totalTokens))
                .estimatedCostUsd(BigDecimal.valueOf(costUsd).setScale(6, RoundingMode.HALF_UP))
                .estimatedCostInr(BigDecimal.valueOf(costInr).setScale(4, RoundingMode.HALF_UP))
                .latencyMs(Math.max(0L, latencyMs))
                .cacheHit(false)
                .status("SUCCESS")
                .build());

        return costUsd;
    }

    public void recordCacheHit(String feature, String model, int savedTokensEstimate, long latencyMs) {
        persistUsageLog(AiUsageLog.builder()
                .feature(normalizeFeature(feature))
                .model(model != null ? model : "cache")
                .promptTokens(0)
                .completionTokens(0)
                .cachedTokens(Math.max(0, savedTokensEstimate))
                .totalTokens(Math.max(0, savedTokensEstimate))
                .estimatedCostUsd(BigDecimal.ZERO)
                .estimatedCostInr(BigDecimal.ZERO)
                .latencyMs(Math.max(0L, latencyMs))
                .cacheHit(true)
                .status("CACHE_HIT")
                .build());
    }

    public void recordFailedCall(String feature, String model, long latencyMs) {
        persistUsageLog(AiUsageLog.builder()
                .feature(normalizeFeature(feature))
                .model(model != null ? model : "unknown")
                .promptTokens(0)
                .completionTokens(0)
                .cachedTokens(0)
                .totalTokens(0)
                .estimatedCostUsd(BigDecimal.ZERO)
                .estimatedCostInr(BigDecimal.ZERO)
                .latencyMs(Math.max(0L, latencyMs))
                .cacheHit(false)
                .status("FAILED")
                .build());
    }

    private synchronized void addSpendInMemory(double costUsd) {
        LocalDate today = LocalDate.now();
        if (!today.equals(trackedDate)) {
            trackedDate = today;
            inMemoryTodaySpendUsd = 0.0;
            seededTodayFromDb = false;
        }
        inMemoryTodaySpendUsd += Math.max(0.0, costUsd);
    }

    private void persistUsageLog(AiUsageLog entry) {
        if (aiUsageLogRepository == null) return;
        try {
            aiUsageLogRepository.save(entry);
        } catch (Exception e) {
            log.warn("Failed to persist unified AI usage telemetry [{}]: {}", entry.getFeature(), e.getMessage());
        }
    }

    private String normalizeFeature(String feature) {
        if (feature == null || feature.isBlank()) return "General AI";
        return feature.length() > 100 ? feature.substring(0, 100) : feature;
    }
}
