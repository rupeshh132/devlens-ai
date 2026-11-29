package com.devlens.api.interview;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.resume.Resume;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.skillgap.SkillGapAnalysis;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import com.devlens.api.service.GroqClientService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class InterviewService {

    private static final Set<String> ALLOWED_DIFFICULTIES = Set.of("Easy", "Medium", "Hard");

    private final InterviewSessionRepository interviewSessionRepository;
    private final SkillGapAnalysisRepository skillGapAnalysisRepository;
    private final ResumeRepository resumeRepository;
    private final RepositoryRepository repositoryRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final com.devlens.api.service.GamificationService gamificationService;

    @Transactional
    public InterviewSession generateInterviewSession(User user, InterviewSessionRequest request) {
        if (request == null || request.getTargetRole() == null || request.getTargetRole().isBlank()) {
            throw new IllegalArgumentException("Target role is required.");
        }
        String cleanRole = request.getTargetRole().trim();
        log.info("Generating interview session for user: {} and role: {}", user.getEmail(), cleanRole);

        String skillsContext = resolveInterviewContext(user, cleanRole);

        String questionsJson;
        try {
            String rawJson = groqClientService.generateInterviewQuestions(cleanRole, skillsContext);
            questionsJson = validateAndNormalizeQuestionsJson(rawJson, false);
        } catch (Exception e) {
            log.warn("Groq AI interview generation failed for '{}', using cached template fallback: {}",
                    cleanRole, e.getMessage());
            try {
                questionsJson = validateAndNormalizeQuestionsJson(devTemplateCache.getInterviewQuestions(cleanRole), true);
            } catch (Exception fallbackEx) {
                throw new IllegalStateException("Failed to build fallback interview questions", fallbackEx);
            }
        }

        InterviewSession session = InterviewSession.builder()
                .user(user)
                .targetRole(cleanRole)
                .sessionData(questionsJson)
                .build();

        return interviewSessionRepository.save(session);
    }

    private String resolveInterviewContext(User user, String cleanRole) {
        String existingGap = skillGapAnalysisRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .map(SkillGapAnalysis::getGapReport)
                .filter(report -> report != null && !report.isBlank())
                .orElse(null);
        if (existingGap != null) {
            return existingGap;
        }

        Resume latestResume = resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId()).orElse(null);
        boolean hasResume = latestResume != null && latestResume.getParsedText() != null && !latestResume.getParsedText().isBlank();

        List<Repository> repos = repositoryRepository
                .findByUserIdAndStatusNot(user.getId(), RepositoryStatus.DELETED, PageRequest.of(0, 15))
                .getContent();
        Set<String> repoLangs = new LinkedHashSet<>();
        for (Repository repo : repos) {
            String lang = repo.getLanguage();
            if (lang != null && !lang.isBlank()
                    && !"Unknown".equalsIgnoreCase(lang)
                    && !"Not Detected".equalsIgnoreCase(lang)) {
                repoLangs.add(lang.trim());
            }
        }
        boolean hasRepos = !repoLangs.isEmpty();

        if (!hasResume && !hasRepos) {
            return "{\"targetRole\":\"" + cleanRole.replace("\"", "\\\"") + "\"}";
        }

        StringBuilder profileBuilder = new StringBuilder();
        profileBuilder.append("Target Role: ").append(cleanRole).append("\n");
        if (hasResume) {
            profileBuilder.append("Candidate Resume:\n").append(latestResume.getParsedText()).append("\n\n");
        }
        if (hasRepos) {
            profileBuilder.append("Connected GitHub / Local Codebase Languages: ")
                    .append(String.join(", ", repoLangs)).append("\n");
        }
        return profileBuilder.toString();
    }

    private String validateAndNormalizeQuestionsJson(String rawJson, boolean isTemplateFallback) throws Exception {
        String cleaned = stripMarkdownFences(rawJson);
        JsonNode root = objectMapper.readTree(cleaned);
        if (!(root instanceof ObjectNode obj)) {
            throw new IllegalArgumentException("Interview questions response is not a JSON object.");
        }
        JsonNode questionsNode = obj.get("questions");
        if (!(questionsNode instanceof ArrayNode rawQuestions) || rawQuestions.isEmpty()) {
            throw new IllegalArgumentException("Interview questions response must include a non-empty questions array.");
        }

        ArrayNode normalizedQuestions = objectMapper.createArrayNode();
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

            String rawDiff = qObj.path("difficulty").asText("Medium").trim();
            String normalizedDiff = ALLOWED_DIFFICULTIES.stream()
                    .filter(d -> d.equalsIgnoreCase(rawDiff))
                    .findFirst()
                    .orElse("Medium");
            qObj.put("difficulty", normalizedDiff);

            normalizedQuestions.add(qObj);
        }

        if (normalizedQuestions.isEmpty()) {
            throw new IllegalArgumentException("Interview questions array contained no valid questions.");
        }

        obj.set("questions", normalizedQuestions);
        obj.put("isTemplateFallback", isTemplateFallback);
        return objectMapper.writeValueAsString(obj);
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
        boolean hasAnyAnswer = answers.stream()
                .anyMatch(a -> a != null && a.getUserAnswer() != null && !a.getUserAnswer().isBlank());
        if (!hasAnyAnswer) {
            throw new IllegalArgumentException("Please answer at least one question before submitting.");
        }
        log.info("Evaluating interview with {} answers", answers.size());

        InterviewEvaluationResponse response;
        boolean usedFallback = false;
        try {
            String jsonInput = objectMapper.writeValueAsString(request);
            String responseJson = stripMarkdownFences(groqClientService.evaluateInterviewAnswers(jsonInput));
            response = objectMapper.readValue(responseJson, InterviewEvaluationResponse.class);
            if (response == null || response.getFeedback() == null || response.getFeedback().isEmpty()) {
                throw new IllegalArgumentException("AI evaluation response missing feedback items.");
            }
            response.setOverallScore(Math.max(0, Math.min(100, response.getOverallScore())));
            for (InterviewEvaluationResponse.FeedbackItem item : response.getFeedback()) {
                item.setScore(Math.max(0, Math.min(100, item.getScore())));
                if (item.getFeedback() == null || item.getFeedback().isBlank()) {
                    item.setFeedback("Answer reviewed.");
                }
            }
            response.setFallbackEvaluation(false);
        } catch (Exception e) {
            log.warn("AI interview evaluation failed ({}), computing deterministic keyword-overlap fallback.", e.getMessage());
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

    private InterviewEvaluationResponse evaluateDeterministically(List<InterviewEvaluationRequest.AnswerItem> answers) {
        List<InterviewEvaluationResponse.FeedbackItem> items = new ArrayList<>();
        int totalScore = 0;

        for (InterviewEvaluationRequest.AnswerItem item : answers) {
            String userAns = item.getUserAnswer() != null ? item.getUserAnswer().trim() : "";
            String expected = item.getExpectedAnswer() != null ? item.getExpectedAnswer().trim() : "";
            int score;
            String fb;

            if (userAns.isEmpty()) {
                score = 0;
                fb = "No answer was submitted. Key points expected: " + expected;
            } else {
                Set<String> expectedTokens = Arrays.stream(expected.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
                        .filter(w -> w.length() >= 4)
                        .collect(Collectors.toSet());
                String lowerAns = userAns.toLowerCase(Locale.ROOT);
                long hits = expectedTokens.stream().filter(lowerAns::contains).count();
                int ratio = expectedTokens.isEmpty() ? 60 : (int) Math.min(100, Math.round((hits * 100.0) / Math.max(1, expectedTokens.size()) * 1.4));
                score = Math.max(userAns.length() >= 20 ? 35 : 20, ratio);
                fb = "Covered " + hits + " core concept keywords. Reference strategy: " + expected;
            }

            InterviewEvaluationResponse.FeedbackItem fbItem = new InterviewEvaluationResponse.FeedbackItem();
            fbItem.setQuestion(item.getQuestion());
            fbItem.setScore(score);
            fbItem.setFeedback(fb);
            items.add(fbItem);
            totalScore += score;
        }

        InterviewEvaluationResponse res = new InterviewEvaluationResponse();
        res.setOverallScore(answers.isEmpty() ? 0 : Math.round((float) totalScore / answers.size()));
        res.setFeedback(items);
        return res;
    }
}
