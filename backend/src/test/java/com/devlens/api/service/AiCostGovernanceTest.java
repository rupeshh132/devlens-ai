package com.devlens.api.service;

import com.devlens.api.exception.AiRateLimitException;
import com.devlens.api.security.PromptSanitizer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class AiCostGovernanceTest {

    @Test
    void calculatesTieredModelAndCachedPromptPricingAccurately() {
        AiCostGovernanceService gov = new AiCostGovernanceService();

        double fastCost = gov.estimateCostUsd(GroqClientService.FAST_MODEL, 1_000_000, 1_000_000, 0);
        double heavyCost = gov.estimateCostUsd(GroqClientService.HEAVY_MODEL, 1_000_000, 1_000_000, 0);
        double fastCachedCost = gov.estimateCostUsd(GroqClientService.FAST_MODEL, 1_000_000, 0, 800_000);

        assertEquals(0.375, fastCost, 1e-6);
        assertEquals(0.75, heavyCost, 1e-6);
        assertTrue(fastCost < heavyCost);
        // 200k uncached ($0.075/1M = $0.015) + 800k cached ($0.0375/1M = $0.030) = $0.045
        assertEquals(0.045, fastCachedCost, 1e-6);
    }

    @Test
    void routesRoutineDoubtsToFastModelAndComplexDerivationsToHeavyModel() {
        AiCostGovernanceService gov = new AiCostGovernanceService();

        assertEquals(GroqClientService.FAST_MODEL,
                gov.selectDoubtModel("Electricity", "What is Ohm's Law?"));

        assertEquals(GroqClientService.HEAVY_MODEL,
                gov.selectDoubtModel("Physics", "Derive the expression for lens maker formula step by step"));

        assertEquals(GroqClientService.HEAVY_MODEL,
                gov.selectDoubtModel("Chemistry", "x".repeat(300)));
    }

    @Test
    void enforcesDailyUsdBudgetCapAndDownTiersUnderBudgetPressure() {
        AiCostGovernanceService gov = new AiCostGovernanceService(null, null, 1.00);

        // At 85% of $1.00 budget ($0.85), complex doubts down-tier automatically to FAST_MODEL
        gov.recordLiveCall("Code Analysis", GroqClientService.HEAVY_MODEL, 5_000_000, 166_666, 0, 5_166_666, 200L);
        assertTrue(gov.isUnderBudgetPressure());
        assertEquals(GroqClientService.FAST_MODEL,
                gov.selectDoubtModel("Physics", "Derive Kirchhoff's laws step by step"));

        // Exceed remaining budget ($0.20 more -> >= $1.00) -> circuit breaker trips
        gov.recordLiveCall("Code Analysis", GroqClientService.HEAVY_MODEL, 1_000_000, 100_000, 0, 1_100_000, 150L);
        assertThrows(AiRateLimitException.class, () -> gov.checkDailyBudgetOrThrow("AI Doubt Solver"));
    }

    @Test
    void cachesRepeatedDoubtResponsesAndAvoidsDuplicateHttpCalls() throws Exception {
        AtomicInteger httpCalls = new AtomicInteger(0);
        HttpServer server = HttpServer.create(new InetSocketAddress(0), 0);
        server.createContext("/chat", exchange -> {
            httpCalls.incrementAndGet();
            String body = """
                    {
                      "model": "openai/gpt-oss-20b",
                      "choices": [{"message": {"content": "Ohm's Law states V = IR."}}],
                      "usage": {"prompt_tokens": 120, "completion_tokens": 45, "total_tokens": 165}
                    }
                    """;
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        });
        server.start();

        try {
            String url = "http://localhost:" + server.getAddress().getPort() + "/chat";
            AiCostGovernanceService gov = new AiCostGovernanceService(null, null, 10.0);
            GroqClientService groq = new GroqClientService(
                    url, "test-key", GroqClientService.HEAVY_MODEL, new ObjectMapper(), new PromptSanitizer(), gov
            );

            GroqClientService.GroqCallResult first = groq.solveDoubtWithUsage("Electricity", "What is Ohm's Law?");
            GroqClientService.GroqCallResult second = groq.solveDoubtWithUsage("Electricity", "  what is ohm's law? ");

            assertEquals(1, httpCalls.get(), "Second normalized doubt should hit response cache without HTTP call");
            assertFalse(first.isCacheHit());
            assertTrue(second.isCacheHit());
            assertEquals("Ohm's Law states V = IR.", second.getContent());
            assertEquals(0, second.getTotalTokens());
            assertEquals(165, second.getCachedTokens());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void expiresCachedResponsesAfterTtlElapses() {
        var now = new java.util.concurrent.atomic.AtomicLong(1_700_000_000_000L);
        java.time.Clock mutableClock = new java.time.Clock() {
            @Override public java.time.ZoneId getZone() { return java.time.ZoneOffset.UTC; }
            @Override public java.time.Clock withZone(java.time.ZoneId zone) { return this; }
            @Override public java.time.Instant instant() { return java.time.Instant.ofEpochMilli(now.get()); }
        };
        AiCostGovernanceService gov = new AiCostGovernanceService(mutableClock);
        String key = gov.buildCacheKey("AI Doubt Solver", GroqClientService.FAST_MODEL, "sample");
        gov.putCachedResponse(key, "cached value", GroqClientService.FAST_MODEL, 100, Duration.ofSeconds(10));

        assertTrue(gov.getCachedResponse(key).isPresent());
        now.addAndGet(10_001L);
        assertTrue(gov.getCachedResponse(key).isEmpty());
    }
}
