package com.devlens.api.interview;

import com.devlens.api.entity.User;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.skillgap.SkillGapAnalysis;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import com.devlens.api.service.GroqClientService;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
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

    private final InterviewSessionRepository interviewSessionRepository;
    private final SkillGapAnalysisRepository skillGapAnalysisRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final com.devlens.api.service.GamificationService gamificationService;

    @Transactional
    public InterviewSession generateInterviewSession(User user, InterviewSessionRequest request) {
        log.info("Generating interview session for user: {} and role: {}", user.getEmail(), request.getTargetRole());

        Optional<SkillGapAnalysis> latestAnalysis = skillGapAnalysisRepository.findFirstByUserOrderByCreatedAtDesc(user);
        String skillsJson = latestAnalysis.map(SkillGapAnalysis::getGapReport).orElse("{}");

        String questionsJson;
        try {
            questionsJson = groqClientService.generateInterviewQuestions(request.getTargetRole(), skillsJson);
            objectMapper.readTree(questionsJson);
        } catch (Exception e) {
            log.warn("Groq AI interview generation failed for '{}', using cached template fallback: {}",
                    request.getTargetRole(), e.getMessage());
            questionsJson = devTemplateCache.getInterviewQuestions(request.getTargetRole());
        }

        InterviewSession session = InterviewSession.builder()
                .user(user)
                .targetRole(request.getTargetRole())
                .sessionData(questionsJson)
                .build();

        return interviewSessionRepository.save(session);
    }

    @Transactional(readOnly = true)
    public Optional<InterviewSession> getLatestSession(User user) {
        return interviewSessionRepository.findFirstByUserOrderByCreatedAtDesc(user);
    }

    @Transactional
    public InterviewEvaluationResponse evaluateInterview(User user, InterviewEvaluationRequest request) {
        List<InterviewEvaluationRequest.AnswerItem> answers = request.getAnswers() != null ? request.getAnswers() : List.of();
        log.info("Evaluating interview with {} answers", answers.size());

        InterviewEvaluationResponse response;
        try {
            String jsonInput = objectMapper.writeValueAsString(request);
            String responseJson = groqClientService.evaluateInterviewAnswers(jsonInput);
            response = objectMapper.readValue(responseJson, InterviewEvaluationResponse.class);
        } catch (Exception e) {
            log.warn("AI interview evaluation failed ({}), computing deterministic keyword-overlap fallback.", e.getMessage());
            response = evaluateDeterministically(answers);
        }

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
                Map<Integer, String> userAnswerMap = new HashMap<>();
                for (int i = 0; i < answers.size(); i++) {
                    userAnswerMap.put(i, answers.get(i).getUserAnswer() != null ? answers.get(i).getUserAnswer() : "");
                }
                Map<String, Object> persisted = new HashMap<>();
                persisted.put("overallScore", response.getOverallScore());
                persisted.put("feedback", response.getFeedback());
                persisted.put("userAnswers", userAnswerMap);
                targetSession.setEvaluationData(objectMapper.writeValueAsString(persisted));
                interviewSessionRepository.save(targetSession);
            }
        } catch (Exception e) {
            log.warn("Could not persist interview evaluation payload: {}", e.getMessage());
        }

        gamificationService.awardPoints(user, 30);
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
