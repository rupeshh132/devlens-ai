package com.devlens.api.interview;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.resume.Resume;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.service.GamificationService;
import com.devlens.api.service.GroqClientService;
import com.devlens.api.skillgap.SkillGapAnalysis;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@Slf4j
public class InterviewService {

    private static final Set<String> ALLOWED_DIFFICULTIES = Set.of("Easy", "Medium", "Hard");
    private static final int DEFAULT_QUESTION_COUNT = 10;

    private final InterviewSessionRepository interviewSessionRepository;
    private final SkillGapAnalysisRepository skillGapAnalysisRepository;
    private final ResumeRepository resumeRepository;
    private final RepositoryRepository repositoryRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final GamificationService gamificationService;
    private final CuratedInterviewBankService curatedInterviewBankService;

    private final Map<String, String> customRoleCache = new ConcurrentHashMap<>();

    @Autowired
    public InterviewService(
            InterviewSessionRepository interviewSessionRepository,
            SkillGapAnalysisRepository skillGapAnalysisRepository,
            ResumeRepository resumeRepository,
            RepositoryRepository repositoryRepository,
            GroqClientService groqClientService,
            DevTemplateCache devTemplateCache,
            ObjectMapper objectMapper,
            GamificationService gamificationService,
            CuratedInterviewBankService curatedInterviewBankService) {
        this.interviewSessionRepository = interviewSessionRepository;
        this.skillGapAnalysisRepository = skillGapAnalysisRepository;
        this.resumeRepository = resumeRepository;
        this.repositoryRepository = repositoryRepository;
        this.groqClientService = groqClientService;
        this.devTemplateCache = devTemplateCache;
        this.objectMapper = objectMapper;
        this.gamificationService = gamificationService;
        this.curatedInterviewBankService = curatedInterviewBankService;
    }

    public InterviewService(
            InterviewSessionRepository interviewSessionRepository,
            SkillGapAnalysisRepository skillGapAnalysisRepository,
            ResumeRepository resumeRepository,
            RepositoryRepository repositoryRepository,
            GroqClientService groqClientService,
            DevTemplateCache devTemplateCache,
            ObjectMapper objectMapper,
            GamificationService gamificationService) {
        this(
                interviewSessionRepository,
                skillGapAnalysisRepository,
                resumeRepository,
                repositoryRepository,
                groqClientService,
                devTemplateCache,
                objectMapper,
                gamificationService,
                new CuratedInterviewBankService(objectMapper)
        );
    }

    @Transactional
    public InterviewSession generateInterviewSession(User user, InterviewSessionRequest request) {
        boolean isDsaMode = request != null && "DSA".equalsIgnoreCase(request.getMode());
        if (request == null || (!isDsaMode && (request.getTargetRole() == null || request.getTargetRole().isBlank()))) {
            throw new IllegalArgumentException("Target role is required.");
        }

        String cleanRole = (request.getTargetRole() != null && !request.getTargetRole().isBlank())
                ? request.getTargetRole().trim()
                : "DSA Coding Test Series";
        int requestedCount = request.getQuestionCount() != null
                ? Math.max(5, Math.min(60, request.getQuestionCount()))
                : (isDsaMode ? 50 : DEFAULT_QUESTION_COUNT);
        String roundFocus = request.getRoundFocus() != null && !request.getRoundFocus().isBlank()
                ? request.getRoundFocus().trim()
                : (isDsaMode ? "All Patterns" : "All Rounds");
        String difficultyFilter = request.getDifficultyFilter() != null && !request.getDifficultyFilter().isBlank()
                ? request.getDifficultyFilter().trim()
                : "All";
        Integer practiceSet = request.getPracticeSet();
        boolean includeAiTailored = request.getIncludeAiTailored() == null || request.getIncludeAiTailored();

        log.info("Generating interview session for user: {}, mode: {}, role: {}, count: {}, round: {}, set: {}",
                user.getEmail(), isDsaMode ? "DSA" : "ROLE", cleanRole, requestedCount, roundFocus, practiceSet);

        Set<String> recentQuestions = collectRecentAskedQuestions(user);

        String questionsJson;
        if (isDsaMode) {
            questionsJson = buildDsaSeriesSession(roundFocus, difficultyFilter, practiceSet, requestedCount, recentQuestions);
        } else {
            CandidateContext candidateContext = resolveInterviewContext(user, cleanRole);
            if (curatedInterviewBankService.hasCuratedRoleMatch(cleanRole)) {
                questionsJson = buildHybridOrCuratedSession(
                        cleanRole,
                        requestedCount,
                        roundFocus,
                        practiceSet,
                        includeAiTailored,
                        candidateContext,
                        recentQuestions
                );
            } else {
                questionsJson = buildCustomRoleSession(
                        cleanRole,
                        requestedCount,
                        roundFocus,
                        practiceSet,
                        candidateContext,
                        recentQuestions
                );
            }
        }

        InterviewSession session = InterviewSession.builder()
                .user(user)
                .targetRole(cleanRole)
                .sessionData(questionsJson)
                .build();

        return interviewSessionRepository.save(session);
    }

    private String buildDsaSeriesSession(
            String patternFocus,
            String difficultyFilter,
            Integer practiceSet,
            int requestedCount,
            Set<String> recentQuestions) {
        List<CuratedInterviewBankService.DsaProblem> selected = curatedInterviewBankService.selectDsaProblems(
                patternFocus, difficultyFilter, practiceSet, requestedCount, recentQuestions);
        List<ObjectNode> nodes = new ArrayList<>();
        for (CuratedInterviewBankService.DsaProblem p : selected) {
            ObjectNode node = objectMapper.createObjectNode();
            node.put("id", p.getId());
            node.put("title", p.getTitle());
            node.put("question", p.getQuestion());
            node.put("expectedAnswer", p.getExpectedAnswer());
            node.put("difficulty", normalizeDifficulty(p.getDifficulty()));
            node.put("round", p.getPattern());
            node.put("hint", p.getHint());
            node.put("starterJava", p.getStarterJava());
            node.put("starterPython", p.getStarterPython());
            node.put("starterJs", p.getStarterJs());
            nodes.add(node);
        }
        return serializeSessionPayload(nodes, false, "dsa_series", patternFocus, practiceSet, "DSA");
    }

    private String buildHybridOrCuratedSession(
            String cleanRole,
            int requestedCount,
            String roundFocus,
            Integer practiceSet,
            boolean includeAiTailored,
            CandidateContext candidateContext,
            Set<String> recentQuestions) {

        List<ObjectNode> finalQuestions = new ArrayList<>();
        boolean aiUsed = false;

        boolean shouldPersonalizeWithAi = candidateContext.hasPersonalContext
                && includeAiTailored
                && practiceSet == null
                && "All Rounds".equalsIgnoreCase(roundFocus)
                && requestedCount >= 6
                && requestedCount <= 20;

        List<ObjectNode> aiTailoredNodes = new ArrayList<>();
        if (shouldPersonalizeWithAi) {
            try {
                String rawAiJson = groqClientService.generatePersonalizedProjectQuestions(
                        cleanRole, candidateContext.promptText, 2);
                aiTailoredNodes = parseNormalizedQuestionNodes(rawAiJson);
                if (aiTailoredNodes.size() > 2) {
                    aiTailoredNodes = aiTailoredNodes.subList(0, 2);
                }
                aiUsed = !aiTailoredNodes.isEmpty();
            } catch (Exception e) {
                log.warn("Lightweight AI tailored questions skipped for '{}': {}", cleanRole, e.getMessage());
            }
        }

        int curatedNeeded = Math.max(1, requestedCount - aiTailoredNodes.size());
        List<CuratedInterviewBankService.BankQuestion> curatedList = curatedInterviewBankService.selectQuestions(
                cleanRole, roundFocus, practiceSet, curatedNeeded, recentQuestions);

        for (CuratedInterviewBankService.BankQuestion bq : curatedList) {
            ObjectNode node = objectMapper.createObjectNode();
            node.put("question", bq.getQuestion());
            node.put("expectedAnswer", bq.getExpectedAnswer());
            node.put("difficulty", normalizeDifficulty(bq.getDifficulty()));
            node.put("round", bq.getRound() != null && !bq.getRound().isBlank() ? bq.getRound() : "Core Internals");
            finalQuestions.add(node);
        }

        for (ObjectNode aiNode : aiTailoredNodes) {
            if (!aiNode.hasNonNull("round") || aiNode.path("round").asText("").isBlank()) {
                aiNode.put("round", "Project & Resume Deep-Dive");
            }
            finalQuestions.add(aiNode);
        }

        return serializeSessionPayload(
                finalQuestions,
                false,
                aiUsed ? "hybrid" : "curated",
                roundFocus,
                practiceSet,
                "ROLE"
        );
    }

    private String buildCustomRoleSession(
            String cleanRole,
            int requestedCount,
            String roundFocus,
            Integer practiceSet,
            CandidateContext candidateContext,
            Set<String> recentQuestions) {

        int aiRequested = Math.min(15, requestedCount);
        String cacheKey = cleanRole.toLowerCase(Locale.ROOT) + "|" + roundFocus.toLowerCase(Locale.ROOT) + "|" + aiRequested;
        String cached = customRoleCache.get(cacheKey);
        if (cached != null && !candidateContext.hasPersonalContext && requestedCount <= 15) {
            return cached;
        }

        try {
            String rawJson = groqClientService.generateInterviewQuestions(
                    cleanRole, candidateContext.promptText, aiRequested, roundFocus);
            List<ObjectNode> nodes = parseNormalizedQuestionNodes(rawJson);
            if (requestedCount > nodes.size()) {
                List<CuratedInterviewBankService.BankQuestion> topUp = curatedInterviewBankService.selectQuestions(
                        "Software Engineer", roundFocus, practiceSet, requestedCount - nodes.size(), recentQuestions);
                for (CuratedInterviewBankService.BankQuestion bq : topUp) {
                    ObjectNode node = objectMapper.createObjectNode();
                    node.put("question", bq.getQuestion());
                    node.put("expectedAnswer", bq.getExpectedAnswer());
                    node.put("difficulty", normalizeDifficulty(bq.getDifficulty()));
                    node.put("round", bq.getRound());
                    nodes.add(node);
                }
            }
            String normalized = serializeSessionPayload(nodes, false, "ai_custom", roundFocus, practiceSet, "ROLE");
            if (!candidateContext.hasPersonalContext && requestedCount <= 15 && customRoleCache.size() < 100) {
                customRoleCache.put(cacheKey, normalized);
            }
            return normalized;
        } catch (Exception e) {
            log.warn("Custom role AI generation failed for '{}', falling back to curated/template pool: {}",
                    cleanRole, e.getMessage());
            List<CuratedInterviewBankService.BankQuestion> fallback = curatedInterviewBankService.selectQuestions(
                    "Software Engineer", roundFocus, practiceSet, requestedCount, recentQuestions);
            if (!fallback.isEmpty()) {
                List<ObjectNode> nodes = new ArrayList<>();
                for (CuratedInterviewBankService.BankQuestion bq : fallback) {
                    ObjectNode node = objectMapper.createObjectNode();
                    node.put("question", bq.getQuestion());
                    node.put("expectedAnswer", bq.getExpectedAnswer());
                    node.put("difficulty", normalizeDifficulty(bq.getDifficulty()));
                    node.put("round", bq.getRound());
                    nodes.add(node);
                }
                return serializeSessionPayload(nodes, true, "fallback", roundFocus, practiceSet, "ROLE");
            }
            try {
                return validateAndNormalizeQuestionsJson(
                        devTemplateCache.getInterviewQuestions(cleanRole), true, "fallback", roundFocus, practiceSet);
            } catch (Exception fallbackEx) {
                throw new IllegalStateException("Failed to build fallback interview questions", fallbackEx);
            }
        }
    }

    private Set<String> collectRecentAskedQuestions(User user) {
        Set<String> asked = new LinkedHashSet<>();
        try {
            List<InterviewSession> recent = interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user);
            if (recent == null) return asked;
            for (int i = 0; i < Math.min(3, recent.size()); i++) {
                String sessionJson = recent.get(i).getSessionData();
                if (sessionJson == null || sessionJson.isBlank()) continue;
                JsonNode root = objectMapper.readTree(stripMarkdownFences(sessionJson));
                JsonNode qArr = root.path("questions");
                if (qArr.isArray()) {
                    for (JsonNode q : qArr) {
                        String text = q.path("question").asText("").trim();
                        if (!text.isBlank()) {
                            asked.add(text);
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Could not parse previous sessions for deduplication: {}", e.getMessage());
        }
        return asked;
    }

    private static class CandidateContext {
        final boolean hasPersonalContext;
        final String promptText;

        CandidateContext(boolean hasPersonalContext, String promptText) {
            this.hasPersonalContext = hasPersonalContext;
            this.promptText = promptText;
        }
    }

    private CandidateContext resolveInterviewContext(User user, String cleanRole) {
        String existingGap = skillGapAnalysisRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .map(SkillGapAnalysis::getGapReport)
                .filter(report -> report != null && !report.isBlank())
                .orElse(null);

        Resume latestResume = resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId()).orElse(null);
        boolean hasResume = latestResume != null && latestResume.getParsedText() != null && !latestResume.getParsedText().isBlank();

        List<Repository> repos = repositoryRepository
                .findByUserIdAndStatusNot(user.getId(), RepositoryStatus.DELETED, PageRequest.of(0, 15))
                .getContent();
        Set<String> repoLangs = new LinkedHashSet<>();
        Set<String> repoNames = new LinkedHashSet<>();
        for (Repository repo : repos) {
            if (repo.getName() != null && !repo.getName().isBlank()) {
                repoNames.add(repo.getName().trim());
            }
            String lang = repo.getLanguage();
            if (lang != null && !lang.isBlank()
                    && !"Unknown".equalsIgnoreCase(lang)
                    && !"Not Detected".equalsIgnoreCase(lang)) {
                repoLangs.add(lang.trim());
            }
        }
        boolean hasRepos = !repoLangs.isEmpty() || !repoNames.isEmpty();
        boolean hasPersonal = hasResume || hasRepos || existingGap != null;

        if (!hasPersonal) {
            return new CandidateContext(false, "{\"targetRole\":\"" + cleanRole.replace("\"", "\\\"") + "\"}");
        }

        StringBuilder profileBuilder = new StringBuilder();
        profileBuilder.append("Target Role: ").append(cleanRole).append("\n");
        if (hasRepos) {
            profileBuilder.append("Connected GitHub Repositories: ").append(String.join(", ", repoNames)).append("\n");
            if (!repoLangs.isEmpty()) {
                profileBuilder.append("Primary Codebase Languages: ").append(String.join(", ", repoLangs)).append("\n");
            }
        }
        if (hasResume) {
            String snippet = latestResume.getParsedText().trim();
            if (snippet.length() > 1400) {
                snippet = snippet.substring(0, 1400);
            }
            profileBuilder.append("Candidate Resume Excerpt:\n").append(snippet).append("\n");
        }
        if (existingGap != null) {
            String gapSnippet = existingGap.trim();
            if (gapSnippet.length() > 800) {
                gapSnippet = gapSnippet.substring(0, 800);
            }
            profileBuilder.append("Recent Skill Gap Findings:\n").append(gapSnippet).append("\n");
        }
        return new CandidateContext(true, profileBuilder.toString());
    }

    private List<ObjectNode> parseNormalizedQuestionNodes(String rawJson) throws Exception {
        String cleaned = stripMarkdownFences(rawJson);
        JsonNode root = objectMapper.readTree(cleaned);
        if (!(root instanceof ObjectNode obj)) {
            throw new IllegalArgumentException("Interview questions response is not a JSON object.");
        }
        JsonNode questionsNode = obj.get("questions");
        if (!(questionsNode instanceof ArrayNode rawQuestions) || rawQuestions.isEmpty()) {
            throw new IllegalArgumentException("Interview questions response must include a non-empty questions array.");
        }

        List<ObjectNode> normalizedQuestions = new ArrayList<>();
        for (JsonNode item : rawQuestions) {
            if (!(item instanceof ObjectNode qObj)) {
                continue;
            }
            String qText = qObj.path("question").asText("").trim();
            if (qText.isBlank()) {
                continue;
            }
            qObj.put("question", qText);
            if (qObj.path("expectedAnswer").asText("").isBlank()) {
                qObj.put("expectedAnswer", "Explain the core concepts, trade-offs, and provide a practical example.");
            }
            qObj.put("difficulty", normalizeDifficulty(qObj.path("difficulty").asText("Medium")));
            if (qObj.path("round").asText("").isBlank()) {
                qObj.put("round", "Core Internals");
            }
            normalizedQuestions.add(qObj);
        }

        if (normalizedQuestions.isEmpty()) {
            throw new IllegalArgumentException("Interview questions array contained no valid questions.");
        }
        return normalizedQuestions;
    }

    private String validateAndNormalizeQuestionsJson(
            String rawJson,
            boolean isTemplateFallback,
            String source,
            String roundFocus,
            Integer practiceSet) throws Exception {
        List<ObjectNode> normalized = parseNormalizedQuestionNodes(rawJson);
        return serializeSessionPayload(normalized, isTemplateFallback, source, roundFocus, practiceSet, "ROLE");
    }

    private String serializeSessionPayload(
            List<ObjectNode> questions,
            boolean isTemplateFallback,
            String source,
            String roundFocus,
            Integer practiceSet,
            String mode) {
        try {
            ObjectNode root = objectMapper.createObjectNode();
            ArrayNode arr = objectMapper.createArrayNode();
            questions.forEach(arr::add);
            root.set("questions", arr);
            root.put("isTemplateFallback", isTemplateFallback);
            root.put("source", source);
            root.put("roundFocus", roundFocus);
            root.put("mode", mode);
            if (practiceSet != null) {
                root.put("practiceSet", practiceSet);
            }
            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to serialize interview session", e);
        }
    }

    private String normalizeDifficulty(String rawDiff) {
        if (rawDiff == null) return "Medium";
        String trimmed = rawDiff.trim();
        return ALLOWED_DIFFICULTIES.stream()
                .filter(d -> d.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElse("Medium");
    }

    private String stripMarkdownFences(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceFirst("(?is)^```json\\s*", "")
                .replaceFirst("(?is)^```\\s*", "")
                .replaceFirst("(?is)```\\s*$", "")
                .trim();
    }

    @Transactional(readOnly = true)
    public Optional<InterviewSession> getLatestSession(User user) {
        return interviewSessionRepository.findFirstByUserOrderByCreatedAtDesc(user);
    }

    @Transactional
    public InterviewEvaluationResponse evaluateInterview(User user, InterviewEvaluationRequest request) {
        List<InterviewEvaluationRequest.AnswerItem> answers = request != null && request.getAnswers() != null
                ? request.getAnswers()
                : List.of();
        if (answers.isEmpty()) {
            throw new IllegalArgumentException("Interview answers are required for evaluation.");
        }
        List<Integer> answeredIndices = new ArrayList<>();
        List<InterviewEvaluationRequest.AnswerItem> answeredOnly = new ArrayList<>();
        for (int i = 0; i < answers.size(); i++) {
            InterviewEvaluationRequest.AnswerItem item = answers.get(i);
            if (item != null && item.getUserAnswer() != null && !item.getUserAnswer().isBlank()) {
                answeredIndices.add(i);
                answeredOnly.add(item);
            }
        }
        if (answeredOnly.isEmpty()) {
            throw new IllegalArgumentException("Please answer at least one question before submitting.");
        }
        log.info("Evaluating interview: {} total questions ({} answered)", answers.size(), answeredOnly.size());

        InterviewEvaluationResponse response;
        boolean usedFallback = false;
        if (answeredOnly.size() <= 10) {
            try {
                InterviewEvaluationRequest compactReq = new InterviewEvaluationRequest();
                compactReq.setSessionId(request.getSessionId());
                compactReq.setAnswers(answeredOnly);
                String jsonInput = objectMapper.writeValueAsString(compactReq);
                String responseJson = stripMarkdownFences(groqClientService.evaluateInterviewAnswers(jsonInput));
                InterviewEvaluationResponse aiRes = objectMapper.readValue(responseJson, InterviewEvaluationResponse.class);
                if (aiRes == null || aiRes.getFeedback() == null || aiRes.getFeedback().isEmpty()) {
                    throw new IllegalArgumentException("AI evaluation response missing feedback items.");
                }
                response = mergePartialAiEvaluation(answers, answeredIndices, aiRes);
                response.setFallbackEvaluation(false);
            } catch (Exception e) {
                log.warn("AI interview evaluation failed ({}), computing deterministic keyword-overlap fallback.", e.getMessage());
                response = evaluateDeterministically(answers);
                response.setFallbackEvaluation(true);
                usedFallback = true;
            }
        } else {
            // Large 11-60Q test-series submissions evaluate cleanly locally to avoid Groq TPM rate limits
            response = evaluateDeterministically(answers);
            response.setFallbackEvaluation(true);
            usedFallback = true;
        }

        boolean shouldAwardXp = true;
        try {
            InterviewSession targetSession = null;
            if (request.getSessionId() != null) {
                targetSession = interviewSessionRepository.findById(request.getSessionId())
                        .filter(s -> s.getUser().getId().equals(user.getId()))
                        .orElse(null);
            }
            if (targetSession == null) {
                targetSession = interviewSessionRepository.findFirstByUserOrderByCreatedAtDesc(user).orElse(null);
            }
            if (targetSession != null) {
                shouldAwardXp = targetSession.getEvaluationData() == null || targetSession.getEvaluationData().isBlank();

                Map<Integer, String> userAnswerMap = new HashMap<>();
                for (int i = 0; i < answers.size(); i++) {
                    userAnswerMap.put(i, answers.get(i).getUserAnswer() != null ? answers.get(i).getUserAnswer() : "");
                }
                Map<String, Object> persisted = new HashMap<>();
                persisted.put("overallScore", response.getOverallScore());
                persisted.put("isFallbackEvaluation", usedFallback);
                persisted.put("feedback", response.getFeedback());
                persisted.put("userAnswers", userAnswerMap);
                targetSession.setEvaluationData(objectMapper.writeValueAsString(persisted));
                interviewSessionRepository.save(targetSession);
            }
        } catch (Exception e) {
            log.warn("Could not persist interview evaluation payload: {}", e.getMessage());
        }

        if (shouldAwardXp) {
            gamificationService.awardPoints(user, 30);
        }
        return response;
    }

    private InterviewEvaluationResponse mergePartialAiEvaluation(
            List<InterviewEvaluationRequest.AnswerItem> allAnswers,
            List<Integer> answeredIndices,
            InterviewEvaluationResponse aiRes) {
        if (answeredIndices.size() == allAnswers.size() && aiRes.getFeedback().size() == allAnswers.size()) {
            aiRes.setOverallScore(Math.max(0, Math.min(100, aiRes.getOverallScore())));
            for (InterviewEvaluationResponse.FeedbackItem item : aiRes.getFeedback()) {
                item.setScore(Math.max(0, Math.min(100, item.getScore())));
                if (item.getFeedback() == null || item.getFeedback().isBlank()) {
                    item.setFeedback("Answer reviewed.");
                }
            }
            return aiRes;
        }

        Map<Integer, InterviewEvaluationResponse.FeedbackItem> aiByIndex = new HashMap<>();
        for (int k = 0; k < answeredIndices.size() && k < aiRes.getFeedback().size(); k++) {
            aiByIndex.put(answeredIndices.get(k), aiRes.getFeedback().get(k));
        }

        List<InterviewEvaluationResponse.FeedbackItem> merged = new ArrayList<>();
        int answeredScoreSum = 0;
        int answeredScoredCount = 0;

        for (int i = 0; i < allAnswers.size(); i++) {
            InterviewEvaluationRequest.AnswerItem src = allAnswers.get(i);
            InterviewEvaluationResponse.FeedbackItem aiItem = aiByIndex.get(i);
            InterviewEvaluationResponse.FeedbackItem out = new InterviewEvaluationResponse.FeedbackItem();
            out.setQuestion(src.getQuestion());
            if (aiItem != null) {
                int s = Math.max(0, Math.min(100, aiItem.getScore()));
                out.setScore(s);
                out.setFeedback(aiItem.getFeedback() != null && !aiItem.getFeedback().isBlank()
                        ? aiItem.getFeedback()
                        : "Answer reviewed.");
                answeredScoreSum += s;
                answeredScoredCount++;
            } else {
                out.setScore(0);
                out.setFeedback("Not attempted. Key points expected: " +
                        (src.getExpectedAnswer() != null ? src.getExpectedAnswer() : ""));
            }
            merged.add(out);
        }

        InterviewEvaluationResponse res = new InterviewEvaluationResponse();
        int avg = answeredScoredCount > 0 ? Math.round((float) answeredScoreSum / answeredScoredCount) : 0;
        res.setOverallScore(avg);
        res.setFeedback(merged);
        return res;
    }

    private InterviewEvaluationResponse evaluateDeterministically(List<InterviewEvaluationRequest.AnswerItem> answers) {
        List<InterviewEvaluationResponse.FeedbackItem> items = new ArrayList<>();
        int answeredScoreSum = 0;
        int answeredCount = 0;

        for (InterviewEvaluationRequest.AnswerItem item : answers) {
            String userAns = item.getUserAnswer() != null ? item.getUserAnswer().trim() : "";
            String expected = item.getExpectedAnswer() != null ? item.getExpectedAnswer().trim() : "";
            int score;
            String fb;

            if (userAns.isEmpty()) {
                score = 0;
                fb = "Not attempted. Key points expected: " + expected;
            } else {
                Set<String> expectedTokens = Arrays.stream(expected.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
                        .filter(w -> w.length() >= 4)
                        .collect(Collectors.toSet());
                String lowerAns = userAns.toLowerCase(Locale.ROOT);
                long hits = expectedTokens.stream().filter(lowerAns::contains).count();
                int ratio = expectedTokens.isEmpty() ? 60 : (int) Math.min(100, Math.round((hits * 100.0) / Math.max(1, expectedTokens.size()) * 1.4));
                score = Math.max(userAns.length() >= 20 ? 35 : 20, ratio);
                fb = "Covered " + hits + " core concept keywords. Reference strategy: " + expected;
                answeredScoreSum += score;
                answeredCount++;
            }

            InterviewEvaluationResponse.FeedbackItem fbItem = new InterviewEvaluationResponse.FeedbackItem();
            fbItem.setQuestion(item.getQuestion());
            fbItem.setScore(score);
            fbItem.setFeedback(fb);
            items.add(fbItem);
        }

        InterviewEvaluationResponse res = new InterviewEvaluationResponse();
        res.setOverallScore(answeredCount == 0 ? 0 : Math.round((float) answeredScoreSum / answeredCount));
        res.setFeedback(items);
        return res;
    }
}
