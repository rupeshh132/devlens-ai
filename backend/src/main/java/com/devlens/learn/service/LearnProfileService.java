package com.devlens.learn.service;

import com.devlens.learn.dto.LearnProfileResponse;
import com.devlens.learn.entity.LearnTestAttempt;
import com.devlens.learn.entity.LearnTransaction;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnTestAttemptRepository;
import com.devlens.learn.repository.LearnTransactionRepository;
import com.devlens.learn.repository.LearnUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.devlens.learn.entity.LearnQuestion;
import com.devlens.learn.entity.LearnTopic;
import com.devlens.learn.entity.LearnUserTopicProgress;
import com.devlens.learn.repository.LearnQuestionRepository;
import com.devlens.learn.repository.LearnTopicRepository;
import com.devlens.learn.repository.LearnUserTopicProgressRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LearnProfileService {

    private final LearnUserRepository userRepository;
    private final LearnTransactionRepository transactionRepository;
    private final LearnTestAttemptRepository testAttemptRepository;
    private final LearnQuestionRepository questionRepository;
    private final LearnTopicRepository topicRepository;
    private final com.devlens.learn.repository.LearnMockTestRepository mockTestRepository;
    private final LeaderboardService leaderboardService;
    private final com.devlens.learn.repository.LearnStudySessionRepository studySessionRepository;
    private final com.devlens.learn.repository.LearnXpLogRepository xpLogRepository;
    private final LearnUserTopicProgressRepository topicProgressRepository;
    private final com.devlens.learn.repository.LearnUserLockerItemRepository lockerItemRepository;
    private final ObjectMapper objectMapper;

    public List<Map<String, Object>> getWeaknessHeatmap(UUID userId) {
        LearnUser user = userRepository.findById(userId).orElseThrow();
        if (!user.isPaidUser()) {
            throw new RuntimeException("PRO_ONLY");
        }

        List<LearnTestAttempt> attempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                .collect(Collectors.toList());

        if (attempts.isEmpty()) {
            return Collections.emptyList();
        }

        // Aggregate topic stats across all completed attempts: topicName -> [correctCount, totalCount]
        Map<String, int[]> cumulativeTopicStats = new HashMap<>();

        for (LearnTestAttempt attempt : attempts) {
            String topicScoresJson = attempt.getTopicScoresJson();
            if (topicScoresJson != null && !topicScoresJson.isBlank()) {
                try {
                    List<Map<String, Object>> list = objectMapper.readValue(
                        topicScoresJson,
                        new TypeReference<List<Map<String, Object>>>() {}
                    );
                    for (Map<String, Object> entry : list) {
                        String topic = (String) entry.get("topic");
                        int correct = ((Number) entry.getOrDefault("correct", 0)).intValue();
                        int total = ((Number) entry.getOrDefault("total", 0)).intValue();

                        if (topic != null && total > 0) {
                            cumulativeTopicStats.putIfAbsent(topic, new int[2]);
                            cumulativeTopicStats.get(topic)[0] += correct;
                            cumulativeTopicStats.get(topic)[1] += total;
                        }
                    }
                } catch (Exception e) {
                    log.warn("Failed to parse topicScoresJson for attempt {}: {}", attempt.getId(), e.getMessage());
                }
            } else if (attempt.getAnswersJson() != null && !attempt.getAnswersJson().isBlank()) {
                // Backward-compatibility: if an attempt was taken before topicScoresJson was populated,
                // we evaluate question topics from answersJson
                try {
                    Map<String, String> answers = objectMapper.readValue(
                        attempt.getAnswersJson(),
                        new TypeReference<Map<String, String>>() {}
                    );
                    List<UUID> qIds = answers.keySet().stream().map(UUID::fromString).collect(Collectors.toList());
                    List<LearnQuestion> questions = questionRepository.findAllById(qIds);
                    for (LearnQuestion q : questions) {
                        if (q.getTopicId() != null) {
                            String topicTitle = topicRepository.findById(q.getTopicId())
                                    .map(LearnTopic::getTitle)
                                    .orElse("General");
                            cumulativeTopicStats.putIfAbsent(topicTitle, new int[2]);
                            cumulativeTopicStats.get(topicTitle)[1]++;
                            String userAns = answers.get(q.getId().toString());
                            if (userAns != null && MockTestService.evaluateQuestionStatic(null, null, q, userAns).correct) {
                                cumulativeTopicStats.get(topicTitle)[0]++;
                            }
                        }
                    }
                } catch (Exception e) {
                    log.warn("Failed to compute backward-compatible topic scores for attempt {}: {}", attempt.getId(), e.getMessage());
                }
            }
        }

        if (cumulativeTopicStats.isEmpty()) {
            return Collections.emptyList();
        }

        // Build sorted heatmap: weakest topics first
        List<Map<String, Object>> heatmap = new ArrayList<>();
        for (Map.Entry<String, int[]> entry : cumulativeTopicStats.entrySet()) {
            String topic = entry.getKey();
            int correct = entry.getValue()[0];
            int total = entry.getValue()[1];
            int accuracy = total > 0 ? (int) Math.round((correct * 100.0) / total) : 0;

            String status;
            String color;
            if (accuracy < 40) {
                status = "CRITICAL";
                color = "#e11d48"; // Red
            } else if (accuracy < 60) {
                status = "WEAK";
                color = "#f43f5e"; // Rose
            } else if (accuracy < 80) {
                status = "GOOD";
                color = "#3b82f6"; // Blue
            } else {
                status = "STRONG";
                color = "#10b981"; // Emerald
            }

            Map<String, Object> map = new HashMap<>();
            map.put("topic", topic);
            map.put("accuracy", accuracy);
            map.put("status", status);
            map.put("color", color);
            map.put("totalQuestions", total);
            map.put("correctQuestions", correct);
            heatmap.add(map);
        }

        // Sort by accuracy ascending (weakest topics first so student knows what to improve)
        heatmap.sort((a, b) -> Integer.compare((int) a.get("accuracy"), (int) b.get("accuracy")));

        return heatmap;
    }

    @org.springframework.transaction.annotation.Transactional
    public LearnProfileResponse getProfile(UUID userId) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));

        List<LearnTransaction> txns = transactionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        List<LearnTestAttempt> attempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(userId);

        LearnProfileResponse response = new LearnProfileResponse();
        response.setId(user.getId());
        response.setFullName(user.getFullName() != null ? user.getFullName() : "Student Name");
        response.setEmail(user.getEmail());
        response.setPhone(user.getPhone());
        response.setExamGoal(user.getExamGoal() != null ? user.getExamGoal() : "Not Set");
        response.setTargetExamDate(user.getTargetExamDate());
        if (user.getTargetExamDate() != null) {
            response.setDaysRemaining(java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.now(), user.getTargetExamDate()));
        }
        response.setSubscriptionPlan(user.getSubscriptionPlan());
        response.setPaidUser(user.isPaidUser());
        response.setSubscribedUntil(user.getSubscribedUntil());
        response.setJoinedDate(user.getCreatedAt());

        // Unified completed stats calculation: ONLY completed attempts count as Tests Taken
        List<LearnTestAttempt> completedAttempts = attempts.stream()
                .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                .collect(Collectors.toList());
        response.setTotalTestsTaken(completedAttempts.size());

        long totalCorrectAll = 0;
        long totalAttemptedAll = 0;
        long examTestSeconds = 0;
        for (LearnTestAttempt att : completedAttempts) {
            int correct = att.getCorrectAnswers() != null ? att.getCorrectAnswers() : 0;
            int wrong = att.getWrongAnswers() != null ? att.getWrongAnswers() : 0;
            totalCorrectAll += correct;
            totalAttemptedAll += (correct + wrong);

            if (att.getTimeTakenSeconds() != null && att.getTimeTakenSeconds() > 0) {
                examTestSeconds += att.getTimeTakenSeconds();
            } else if (att.getStartedAt() != null && att.getSubmittedAt() != null && !att.getSubmittedAt().isBefore(att.getStartedAt())) {
                long secs = java.time.Duration.between(att.getStartedAt(), att.getSubmittedAt()).getSeconds();
                examTestSeconds += Math.min(secs, 4 * 3600L);
            }
        }
        response.setAverageAccuracy(
                totalAttemptedAll > 0 ? Math.round(((totalCorrectAll * 100.0) / totalAttemptedAll) * 10.0) / 10.0 : 0.0
        );
        
        // Clean up any legacy PASSIVE sessions for this user so fake study time is cleared
        List<com.devlens.learn.entity.LearnStudySession> allSessions = studySessionRepository.findByUserId(userId);
        List<com.devlens.learn.entity.LearnStudySession> passiveSessions = allSessions.stream()
                .filter(s -> "PASSIVE".equalsIgnoreCase(s.getSessionType()))
                .collect(Collectors.toList());
        boolean userDirty = false;
        if (!passiveSessions.isEmpty()) {
            int passiveXpToRemove = passiveSessions.stream()
                    .mapToInt(s -> s.getEarnedXp() != null ? s.getEarnedXp() : 0)
                    .sum();
            studySessionRepository.deleteAll(passiveSessions);
            if (passiveXpToRemove > 0 && user.getTotalXp() != null) {
                user.setTotalXp(Math.max(0, user.getTotalXp() - passiveXpToRemove));
                userDirty = true;
            }
            List<com.devlens.learn.entity.LearnXpLog> passiveXpLogs = xpLogRepository.findByUserId(userId).stream()
                    .filter(l -> l.getActivityType() == com.devlens.learn.entity.LearnXpLog.ActivityType.STUDY_TIME && l.getPointsAwarded() == 5)
                    .collect(Collectors.toList());
            if (!passiveXpLogs.isEmpty()) {
                xpLogRepository.deleteAll(passiveXpLogs);
            }
        }

        // Real-time study minutes = Focus Timer sessions + completed Mock Test active minutes
        int focusMinutes = allSessions.stream()
                .filter(s -> "FOCUS_TIMER".equalsIgnoreCase(s.getSessionType()))
                .mapToInt(s -> s.getDurationMinutes() != null ? s.getDurationMinutes() : 0)
                .sum();
        int testMinutes = (int) Math.round(examTestSeconds / 60.0);
        if (testMinutes == 0 && examTestSeconds >= 20) {
            testMinutes = 1;
        }
        int studyMinutes = focusMinutes + testMinutes;
        if (!Objects.equals(user.getStudyMinutes(), studyMinutes)) {
            user.setStudyMinutes(studyMinutes);
            userDirty = true;
        }
        if (userDirty) {
            userRepository.save(user);
        }

        response.setStudyMinutes(studyMinutes);
        response.setStudyHours(studyMinutes / 60);

        if (studyMinutes <= 0) {
            response.setStudyTimeFormatted("0m");
        } else {
            int h = studyMinutes / 60;
            int m = studyMinutes % 60;
            if (h == 0) {
                response.setStudyTimeFormatted(m + "m");
            } else if (m == 0) {
                response.setStudyTimeFormatted(h + "h");
            } else {
                response.setStudyTimeFormatted(h + "h " + m + "m");
            }
        }
        
        // Authoritative XP & All-India Rank synchronized with Monthly Leaderboard
        try {
            java.time.LocalDate now = java.time.LocalDate.now();
            Map<String, Object> myRankData = leaderboardService.getMyRankForMonth(userId, now.getMonthValue(), now.getYear());
            int monthlyXp = ((Number) myRankData.getOrDefault("score", user.getTotalXp() != null ? user.getTotalXp() : 0)).intValue();
            response.setXpPoints(monthlyXp);

            Object myRank = myRankData.get("myRank");
            if (myRank instanceof Number && ((Number) myRank).intValue() > 0) {
                response.setGlobalRank("#" + myRank);
            } else {
                response.setGlobalRank("Unranked");
            }
        } catch (Exception e) {
            log.warn("Failed to fetch leaderboard rank for profile {}: {}", userId, e.getMessage());
            int xp = user.getTotalXp() != null ? user.getTotalXp() : 0;
            response.setXpPoints(xp);
            response.setGlobalRank("Unranked");
        }

        // Transactions mapping
        List<LearnProfileResponse.TransactionDto> txnDtos = txns.stream().map(txn -> {
            LearnProfileResponse.TransactionDto dto = new LearnProfileResponse.TransactionDto();
            dto.setId(txn.getRazorpayPaymentId() != null ? txn.getRazorpayPaymentId() : txn.getId().toString().substring(0, 8).toUpperCase());
            dto.setDate(txn.getCreatedAt());
            dto.setPlan(txn.getPlanName());
            dto.setAmount(txn.getAmount());
            dto.setStatus(txn.getStatus());
            return dto;
        }).collect(Collectors.toList());

        response.setTransactions(txnDtos);

        return response;
    }

    private int calculatePaidUserRank(UUID userId) {
        try {
            List<LearnUser> users = userRepository.findAll().stream()
                .filter(LearnUser::isPaidUser)
                .filter(u -> (u.getTotalXp() != null && u.getTotalXp() > 0))
                .collect(Collectors.toList());
            users.sort((u1, u2) -> Integer.compare(
                u2.getTotalXp() != null ? u2.getTotalXp() : 0,
                u1.getTotalXp() != null ? u1.getTotalXp() : 0
            ));
            for (int i = 0; i < users.size(); i++) {
                if (users.get(i).getId().equals(userId)) {
                    return i + 1;
                }
            }
        } catch (Exception ignored) {}
        return 1;
    }

    public String getStudyPlan(UUID userId) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        
        boolean isPaidUser = user.isPaidUser();
                
        if (!isPaidUser) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Study Plan is available on Pro");
        }
        
        String plan = user.getCurrentStudyPlanJson();
        String goal = user.getExamGoal();
        
        // Auto-invalidate old plan if the user changed their goal class or competitive exam track
        if (plan != null && goal != null) {
            String gUpper = goal.toUpperCase();
            String planHeader = (plan.length() > 220 ? plan.substring(0, 220) : plan).toUpperCase();
            String goalNum = goal.replaceAll("[^0-9]", "");
            boolean mismatch = false;
            if (!goalNum.isEmpty() && !planHeader.contains(goalNum)) {
                mismatch = true;
            } else if (gUpper.contains("NEET") && !planHeader.contains("NEET")) {
                mismatch = true;
            } else if (gUpper.contains("JEE") && gUpper.contains("ADV") && !planHeader.contains("ADVANCED")) {
                mismatch = true;
            } else if (gUpper.contains("JEE") && !gUpper.contains("ADV") && (!planHeader.contains("JEE") || planHeader.contains("ADVANCED"))) {
                mismatch = true;
            }
            if (mismatch) {
                user.setCurrentStudyPlanJson(null);
                userRepository.save(user);
                return null;
            }
        }
        return plan;
    }

    public void updateStudyPlanTask(UUID userId, String taskId, Boolean completed) {
        if (taskId == null || taskId.trim().isEmpty() || completed == null) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "taskId and completed status are required");
        }

        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        
        boolean isPaidUser = user.getSubscriptionPlan() != null &&
                !user.getSubscriptionPlan().equalsIgnoreCase("FREE") &&
                (user.getSubscribedUntil() == null || user.getSubscribedUntil().isAfter(java.time.LocalDateTime.now()));
                
        if (!isPaidUser) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Study Plan is available on Pro");
        }

        String planJson = user.getCurrentStudyPlanJson();
        if (planJson == null || planJson.isEmpty()) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "No active study plan found");
        }

        try {
            com.fasterxml.jackson.databind.node.ObjectNode plan = (com.fasterxml.jackson.databind.node.ObjectNode) objectMapper.readTree(planJson);
            com.fasterxml.jackson.databind.JsonNode modules = plan.get("modules");
            boolean found = false;

            if (modules != null && modules.isArray()) {
                for (com.fasterxml.jackson.databind.JsonNode module : modules) {
                    com.fasterxml.jackson.databind.JsonNode tasks = module.get("tasks");
                    if (tasks != null && tasks.isArray()) {
                        for (com.fasterxml.jackson.databind.JsonNode task : tasks) {
                            if (task.has("id") && task.get("id").asText().equals(taskId)) {
                                ((com.fasterxml.jackson.databind.node.ObjectNode) task).put("completed", completed);
                                found = true;
                                break;
                            }
                        }
                    }
                    if (found) break;
                }
            }

            if (!found) {
                throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Task " + taskId + " not found in user's study plan");
            }

            user.setCurrentStudyPlanJson(objectMapper.writeValueAsString(plan));
            userRepository.save(user);
        } catch (org.springframework.web.server.ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR, "Failed to update study plan");
        }
    }

    public void updatePhone(UUID userId, String phone) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        String cleanPhone = phone != null ? phone.replaceAll("\\D", "") : null;
        if (cleanPhone != null && cleanPhone.length() == 10) {
            user.setPhone(cleanPhone);
            userRepository.save(user);
        } else if (cleanPhone == null || cleanPhone.isEmpty()) {
            user.setPhone(null);
            userRepository.save(user);
        } else {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Phone number must be a valid 10-digit number");
        }
    }

    public void recordPaywallHit(UUID userId) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setPaywallHitCount((user.getPaywallHitCount() != null ? user.getPaywallHitCount() : 0) + 1);
            userRepository.save(user);
        });
    }

    public LearnProfileResponse updateProfileDetails(UUID userId, String fullName) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        if (fullName != null && !fullName.trim().isEmpty()) {
            user.setFullName(fullName.trim());
        }
        userRepository.save(user);
        return getProfile(userId);
    }

    public List<String> getCompletedTopicIds(UUID userId) {
        return topicProgressRepository.findByUserId(userId).stream()
                .map(LearnUserTopicProgress::getTopicId)
                .filter(id -> id != null && !id.isBlank())
                .distinct()
                .collect(Collectors.toList());
    }

    @Transactional
    public List<String> updateTopicProgress(UUID userId, String topicId, boolean completed, List<String> bulkSyncIds) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        String examGoal = user.getExamGoal();

        if (bulkSyncIds != null && !bulkSyncIds.isEmpty()) {
            Set<String> existing = topicProgressRepository.findByUserId(userId).stream()
                    .map(LearnUserTopicProgress::getTopicId)
                    .collect(Collectors.toSet());
            int limit = 0;
            for (String raw : bulkSyncIds) {
                if (limit >= 500) break;
                if (raw == null) continue;
                String clean = raw.trim();
                if (clean.isEmpty() || clean.length() > 160 || existing.contains(clean)) continue;
                LearnUserTopicProgress progress = new LearnUserTopicProgress();
                progress.setUserId(userId);
                progress.setTopicId(clean);
                progress.setExamGoal(examGoal);
                topicProgressRepository.save(progress);
                existing.add(clean);
                limit++;
            }
        }

        if (topicId != null && !topicId.isBlank()) {
            String cleanTopicId = topicId.trim();
            if (cleanTopicId.length() <= 160) {
                Optional<LearnUserTopicProgress> existingOpt =
                        topicProgressRepository.findByUserIdAndTopicId(userId, cleanTopicId);
                if (completed) {
                    if (existingOpt.isEmpty()) {
                        LearnUserTopicProgress progress = new LearnUserTopicProgress();
                        progress.setUserId(userId);
                        progress.setTopicId(cleanTopicId);
                        progress.setExamGoal(examGoal);
                        topicProgressRepository.save(progress);
                    }
                } else {
                    existingOpt.ifPresent(topicProgressRepository::delete);
                }
            }
        }

        return getCompletedTopicIds(userId);
    }

    static boolean matchesGoalTrack(String examGoal, com.devlens.learn.entity.LearnMockTest test) {
        if (examGoal == null || examGoal.isBlank() || test == null) return true;
        String g = examGoal.toLowerCase();
        String tInfo = ((test.getClassLevel() != null ? test.getClassLevel() : "") + " "
                + (test.getTitle() != null ? test.getTitle() : "")).toLowerCase();
        if (g.contains("neet")) {
            return tInfo.contains("neet");
        }
        if (g.contains("jee") && (g.contains("adv") || g.contains("iit"))) {
            return tInfo.contains("adv") || tInfo.contains("iit");
        }
        if (g.contains("jee")) {
            return tInfo.contains("jee") && !tInfo.contains("adv") && !tInfo.contains("iit");
        }
        String classNum = g.replaceAll("[^0-9]", "");
        if (!classNum.isEmpty() && test.getClassLevel() != null) {
            return test.getClassLevel().replaceAll("[^0-9]", "").equals(classNum);
        }
        return true;
    }

    public Map<String, Object> getCompetitiveAnalyticsSummary(UUID userId) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));

        String examGoal = user.getExamGoal() != null ? user.getExamGoal() : "JEE Mains";
        List<LearnTestAttempt> allCompleted = testAttemptRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                .collect(Collectors.toList());

        Map<UUID, com.devlens.learn.entity.LearnMockTest> testMap = Collections.emptyMap();
        if (!allCompleted.isEmpty()) {
            Set<UUID> testIds = allCompleted.stream().map(LearnTestAttempt::getMockTestId).collect(Collectors.toSet());
            testMap = mockTestRepository.findAllById(testIds).stream()
                    .collect(Collectors.toMap(com.devlens.learn.entity.LearnMockTest::getId, t -> t));
        }

        // Scope competitive analytics cleanly to the active examGoal track
        final Map<UUID, com.devlens.learn.entity.LearnMockTest> lookup = testMap;
        List<LearnTestAttempt> completed = allCompleted.stream()
                .filter(a -> matchesGoalTrack(examGoal, lookup.get(a.getMockTestId())))
                .collect(Collectors.toList());

        // Pre-compute chronological attempt order (oldest -> newest) for score progression & retake deltas
        List<Map<String, Object>> scoreTrend = new ArrayList<>();
        Map<UUID, Integer> attemptNumById = new HashMap<>();
        Map<UUID, Double> deltaPctByAttemptId = new HashMap<>();
        Map<UUID, Double> prevBestByAttemptId = new HashMap<>();
        Map<UUID, Double> bestPctByTest = new HashMap<>();
        Map<UUID, Integer> countByTest = new HashMap<>();

        List<LearnTestAttempt> chronological = new ArrayList<>(completed);
        Collections.reverse(chronological);
        for (LearnTestAttempt att : chronological) {
            com.devlens.learn.entity.LearnMockTest test = testMap.get(att.getMockTestId());
            int totalMarks = (test != null && test.getTotalMarks() != null && test.getTotalMarks() > 0)
                    ? test.getTotalMarks() : 100;
            java.math.BigDecimal rawScore = att.getScore() != null ? att.getScore() : java.math.BigDecimal.ZERO;
            double pct = Math.round(((rawScore.doubleValue() / totalMarks) * 100.0) * 10.0) / 10.0;
            int c = att.getCorrectAnswers() != null ? att.getCorrectAnswers() : 0;
            int w = att.getWrongAnswers() != null ? att.getWrongAnswers() : 0;
            double acc = (c + w) > 0 ? Math.round(((c * 100.0) / (c + w)) * 10.0) / 10.0 : 0.0;

            int attemptNumber = countByTest.merge(att.getMockTestId(), 1, Integer::sum);
            Double prevBest = bestPctByTest.get(att.getMockTestId());
            if (prevBest != null) {
                prevBestByAttemptId.put(att.getId(), prevBest);
                deltaPctByAttemptId.put(att.getId(), Math.round((pct - prevBest) * 10.0) / 10.0);
            }
            bestPctByTest.put(att.getMockTestId(), prevBest == null ? pct : Math.max(prevBest, pct));
            attemptNumById.put(att.getId(), attemptNumber);

            Map<String, Object> trendPoint = new LinkedHashMap<>();
            trendPoint.put("attemptId", att.getId());
            trendPoint.put("testId", att.getMockTestId());
            trendPoint.put("title", test != null ? test.getTitle() : "Mock Test");
            trendPoint.put("testType", test != null && test.getTestType() != null ? test.getTestType() : "FULL");
            trendPoint.put("score", rawScore);
            trendPoint.put("maxMarks", totalMarks);
            trendPoint.put("percentage", pct);
            trendPoint.put("accuracy", acc);
            trendPoint.put("attemptNumber", attemptNumber);
            trendPoint.put("submittedAt", att.getSubmittedAt());
            scoreTrend.add(trendPoint);
        }
        if (scoreTrend.size() > 10) {
            scoreTrend = new ArrayList<>(scoreTrend.subList(scoreTrend.size() - 10, scoreTrend.size()));
        }

        // Aggregate subject stats (correct, wrong, partial, total, netScore, maxMarks)
        Map<String, java.math.BigDecimal[]> subjectAgg = new LinkedHashMap<>();
        List<Map<String, Object>> recentHistory = new ArrayList<>();
        double totalPctSum = 0.0;
        int pctCount = 0;
        java.math.BigDecimal bestRaw = java.math.BigDecimal.ZERO;
        java.math.BigDecimal bestMax = java.math.BigDecimal.valueOf(100);
        double bestPct = -100.0;

        for (LearnTestAttempt att : completed) {
            com.devlens.learn.entity.LearnMockTest test = testMap.get(att.getMockTestId());
            int totalMarks = (test != null && test.getTotalMarks() != null && test.getTotalMarks() > 0)
                    ? test.getTotalMarks() : 100;
            java.math.BigDecimal rawScore = att.getScore() != null ? att.getScore() : java.math.BigDecimal.ZERO;
            double pct = (rawScore.doubleValue() / totalMarks) * 100.0;
            totalPctSum += pct;
            pctCount++;
            if (pct > bestPct) {
                bestPct = pct;
                bestRaw = rawScore;
                bestMax = java.math.BigDecimal.valueOf(totalMarks);
            }

            if (recentHistory.size() < 8) {
                Map<String, Object> h = new LinkedHashMap<>();
                h.put("attemptId", att.getId());
                h.put("testId", att.getMockTestId());
                h.put("title", test != null ? test.getTitle() : "Mock Test");
                h.put("testType", test != null && test.getTestType() != null ? test.getTestType() : "FULL");
                h.put("score", rawScore);
                h.put("totalMarks", totalMarks);
                h.put("maxMarks", totalMarks);
                h.put("percentage", Math.round(pct * 10.0) / 10.0);
                h.put("correctAnswers", att.getCorrectAnswers() != null ? att.getCorrectAnswers() : 0);
                h.put("wrongAnswers", att.getWrongAnswers() != null ? att.getWrongAnswers() : 0);
                h.put("submittedAt", att.getSubmittedAt());
                h.put("attemptNumber", attemptNumById.getOrDefault(att.getId(), 1));
                if (prevBestByAttemptId.containsKey(att.getId())) {
                    h.put("previousBestPercentage", prevBestByAttemptId.get(att.getId()));
                    h.put("scoreDeltaPercentage", deltaPctByAttemptId.get(att.getId()));
                }
                recentHistory.add(h);
            }

            if (att.getSubjectStatsJson() != null && !att.getSubjectStatsJson().isBlank()) {
                try {
                    List<Map<String, Object>> stats = objectMapper.readValue(
                            att.getSubjectStatsJson(),
                            new TypeReference<List<Map<String, Object>>>() {}
                    );
                    for (Map<String, Object> row : stats) {
                        String sub = String.valueOf(row.getOrDefault("subject", "General"));
                        subjectAgg.putIfAbsent(sub, new java.math.BigDecimal[] {
                            java.math.BigDecimal.ZERO, java.math.BigDecimal.ZERO, java.math.BigDecimal.ZERO,
                            java.math.BigDecimal.ZERO, java.math.BigDecimal.ZERO, java.math.BigDecimal.ZERO
                        });
                        java.math.BigDecimal[] acc = subjectAgg.get(sub);
                        acc[0] = acc[0].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("correct", 0))));
                        acc[1] = acc[1].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("wrong", 0))));
                        acc[2] = acc[2].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("partial", 0))));
                        acc[3] = acc[3].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("total", 0))));
                        acc[4] = acc[4].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("netScore", 0))));
                        acc[5] = acc[5].add(new java.math.BigDecimal(String.valueOf(row.getOrDefault("maxMarks", 0))));
                    }
                } catch (Exception ignored) {}
            }
        }

        List<Map<String, Object>> subjectBreakdown = new ArrayList<>();
        for (Map.Entry<String, java.math.BigDecimal[]> e : subjectAgg.entrySet()) {
            java.math.BigDecimal[] v = e.getValue();
            int c = v[0].intValue();
            int w = v[1].intValue();
            int p = v[2].intValue();
            int tot = v[3].intValue();
            int att = c + w + p;
            int accPct = att > 0 ? (int) Math.round(((c + p * 0.5) * 100.0) / att) : 0;
            Map<String, Object> sMap = new LinkedHashMap<>();
            sMap.put("subject", e.getKey());
            sMap.put("correct", c);
            sMap.put("wrong", w);
            sMap.put("partial", p);
            sMap.put("total", tot);
            sMap.put("netScore", v[4]);
            sMap.put("maxMarks", v[5]);
            sMap.put("accuracy", accPct);
            subjectBreakdown.add(sMap);
        }

        // Extract deduplicated top recent mistakes + cross-attempt speed & negative bleed autopsy
        List<Map<String, Object>> recentMistakes = new ArrayList<>();
        Set<String> seenMistakeIds = new HashSet<>();
        Map<String, Integer> weakChapters = new LinkedHashMap<>();
        java.math.BigDecimal totalNegativeLost = java.math.BigDecimal.ZERO;
        java.math.BigDecimal whatIfFastRecoverable = java.math.BigDecimal.ZERO;
        int fastWrongCount = 0;
        int slowWrongCount = 0;
        int scannedAttempts = 0;
        for (LearnTestAttempt att : completed) {
            if (scannedAttempts >= 5 || recentMistakes.size() >= 12) break;
            if (att.getAnswersJson() == null || att.getAnswersJson().isBlank()) continue;
            scannedAttempts++;
            com.devlens.learn.entity.LearnMockTest mockTest = testMap.get(att.getMockTestId());
            Map<String, Integer> qTimes = Collections.emptyMap();
            if (att.getQuestionTimesJson() != null && !att.getQuestionTimesJson().isBlank()) {
                try {
                    qTimes = objectMapper.readValue(att.getQuestionTimesJson(), new TypeReference<Map<String, Integer>>() {});
                } catch (Exception ignored) {}
            }
            try {
                Map<String, String> ansMap = objectMapper.readValue(att.getAnswersJson(), new TypeReference<Map<String, String>>() {});
                if (ansMap.isEmpty()) continue;
                List<UUID> qIds = new ArrayList<>();
                for (String k : ansMap.keySet()) {
                    try { qIds.add(UUID.fromString(k)); } catch (Exception ignored) {}
                }
                if (qIds.isEmpty()) continue;
                for (LearnQuestion q : questionRepository.findAllById(qIds)) {
                    String qIdStr = q.getId().toString();
                    String uAns = ansMap.get(qIdStr);
                    if (uAns == null || uAns.isBlank()) continue;
                    MockTestService.QuestionEvaluation ev = MockTestService.evaluateQuestionStatic(mockTest, null, q, uAns);
                    if (ev.evaluatable && !ev.correct) {
                        java.math.BigDecimal negLost = ev.deltaScore.signum() < 0 ? ev.deltaScore.abs() : java.math.BigDecimal.ZERO;
                        totalNegativeLost = totalNegativeLost.add(negLost);
                        int secs = qTimes.getOrDefault(qIdStr, 0);
                        if (secs > 0 && secs < 25) {
                            fastWrongCount++;
                            whatIfFastRecoverable = whatIfFastRecoverable.add(negLost);
                        } else if (secs >= 120) {
                            slowWrongCount++;
                        }

                        String ch = q.getChapter() != null && !q.getChapter().isBlank() ? q.getChapter() : (q.getSubject() != null ? q.getSubject() : "General");
                        weakChapters.put(ch, weakChapters.getOrDefault(ch, 0) + 1);
                        if (recentMistakes.size() < 12 && seenMistakeIds.add(qIdStr)) {
                            Map<String, Object> m = new LinkedHashMap<>();
                            m.put("questionId", qIdStr);
                            m.put("subject", q.getSubject() != null ? q.getSubject() : "General");
                            m.put("chapter", ch);
                            m.put("questionType", q.getQuestionType() != null ? q.getQuestionType() : "MCQ");
                            m.put("questionText", q.getQuestionText());
                            m.put("userAnswer", uAns);
                            m.put("correctAnswer", q.getCorrectAnswer());
                            m.put("explanation", q.getExplanation());
                            m.put("timeSpentSeconds", secs);
                            if (q.getOptionsJson() != null && !q.getOptionsJson().isBlank()) {
                                try {
                                    m.put("options", objectMapper.readValue(q.getOptionsJson(), new TypeReference<Map<String, String>>() {}));
                                } catch (Exception ignored) {}
                            }
                            recentMistakes.add(m);
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        double avgPct = pctCount > 0 ? (totalPctSum / pctCount) : 0.0;
        Map<String, Object> prediction = CompetitiveAnalyticsCalculator.predictOutcome(
                examGoal,
                pctCount > 0 ? java.math.BigDecimal.valueOf(avgPct) : java.math.BigDecimal.ZERO,
                java.math.BigDecimal.valueOf(100)
        );
        Map<String, Object> bestPrediction = CompetitiveAnalyticsCalculator.predictOutcome(examGoal, bestRaw, bestMax);

        Map<String, Object> timeAutopsy = new LinkedHashMap<>();
        timeAutopsy.put("totalNegativeMarksLost", totalNegativeLost.stripTrailingZeros());
        timeAutopsy.put("fastWrongCount", fastWrongCount);
        timeAutopsy.put("slowWrongCount", slowWrongCount);
        timeAutopsy.put("whatIfRecoverableMarks", whatIfFastRecoverable.stripTrailingZeros());

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("examGoal", examGoal);
        resp.put("completedTests", completed.size());
        resp.put("averagePercentage", Math.round(avgPct * 10.0) / 10.0);
        resp.put("prediction", prediction);
        resp.put("bestPrediction", bestPrediction);
        resp.put("subjectBreakdown", subjectBreakdown);
        resp.put("recentMistakes", recentMistakes);
        resp.put("weakChapters", weakChapters);
        resp.put("recentHistory", recentHistory);
        resp.put("scoreTrend", scoreTrend);
        resp.put("timeAutopsy", timeAutopsy);
        return resp;
    }

    @Transactional
    public LearnProfileResponse updateTargetExamDate(UUID userId, String rawIsoDate) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));
        if (rawIsoDate == null || rawIsoDate.trim().isEmpty()) {
            user.setTargetExamDate(null);
        } else {
            try {
                java.time.LocalDate parsed = java.time.LocalDate.parse(rawIsoDate.trim());
                user.setTargetExamDate(parsed);
            } catch (java.time.format.DateTimeParseException ex) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST,
                        "Invalid targetExamDate format. Expected YYYY-MM-DD."
                );
            }
        }
        userRepository.save(user);
        return getProfile(userId);
    }

    public Map<String, Object> getWeeklyDigest(UUID userId) {
        LearnUser user = userRepository.findById(userId)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("User not found"));

        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        java.time.LocalDateTime sevenDaysAgo = now.minusDays(7);
        java.time.LocalDateTime fourteenDaysAgo = now.minusDays(14);
        String examGoal = user.getExamGoal() != null ? user.getExamGoal() : "Not Set";

        // 1. Focus & Mock study minutes in last 7 days vs prior 7 days
        List<com.devlens.learn.entity.LearnStudySession> sessions = studySessionRepository.findByUserId(userId);
        int focus7d = 0;
        int focusPrev7d = 0;
        for (com.devlens.learn.entity.LearnStudySession s : sessions) {
            if (!"FOCUS_TIMER".equalsIgnoreCase(s.getSessionType()) || s.getCreatedAt() == null) continue;
            int mins = s.getDurationMinutes() != null ? s.getDurationMinutes() : 0;
            if (!s.getCreatedAt().isBefore(sevenDaysAgo)) focus7d += mins;
            else if (!s.getCreatedAt().isBefore(fourteenDaysAgo)) focusPrev7d += mins;
        }

        List<LearnTestAttempt> completedAttempts = testAttemptRepository.findByUserIdOrderByStartedAtDesc(userId).stream()
                .filter(a -> "COMPLETED".equalsIgnoreCase(a.getStatus()))
                .collect(Collectors.toList());

        Map<UUID, com.devlens.learn.entity.LearnMockTest> testMap = Collections.emptyMap();
        if (!completedAttempts.isEmpty()) {
            Set<UUID> testIds = completedAttempts.stream().map(LearnTestAttempt::getMockTestId).collect(Collectors.toSet());
            testMap = mockTestRepository.findAllById(testIds).stream()
                    .collect(Collectors.toMap(com.devlens.learn.entity.LearnMockTest::getId, t -> t));
        }

        final Map<UUID, com.devlens.learn.entity.LearnMockTest> lookup = testMap;
        List<LearnTestAttempt> trackAttempts = completedAttempts.stream()
                .filter(a -> matchesGoalTrack(examGoal, lookup.get(a.getMockTestId())))
                .collect(Collectors.toList());

        long mockSeconds7d = 0;
        long mockSecondsPrev7d = 0;
        int tests7d = 0;
        int testsPrev7d = 0;
        long correct7d = 0;
        long attempted7d = 0;
        double pctSum7d = 0.0;

        for (LearnTestAttempt att : trackAttempts) {
            java.time.LocalDateTime ts = att.getSubmittedAt() != null ? att.getSubmittedAt() : att.getStartedAt();
            if (ts == null) continue;
            long secs = att.getTimeTakenSeconds() != null && att.getTimeTakenSeconds() > 0
                    ? att.getTimeTakenSeconds()
                    : (att.getStartedAt() != null && att.getSubmittedAt() != null && !att.getSubmittedAt().isBefore(att.getStartedAt())
                            ? Math.min(java.time.Duration.between(att.getStartedAt(), att.getSubmittedAt()).getSeconds(), 4 * 3600L)
                            : 0L);

            if (!ts.isBefore(sevenDaysAgo)) {
                tests7d++;
                mockSeconds7d += secs;
                int c = att.getCorrectAnswers() != null ? att.getCorrectAnswers() : 0;
                int w = att.getWrongAnswers() != null ? att.getWrongAnswers() : 0;
                correct7d += c;
                attempted7d += (c + w);
                com.devlens.learn.entity.LearnMockTest t = lookup.get(att.getMockTestId());
                int maxMarks = (t != null && t.getTotalMarks() != null && t.getTotalMarks() > 0) ? t.getTotalMarks() : 100;
                double raw = att.getScore() != null ? att.getScore().doubleValue() : 0.0;
                pctSum7d += (raw / maxMarks) * 100.0;
            } else if (!ts.isBefore(fourteenDaysAgo)) {
                testsPrev7d++;
                mockSecondsPrev7d += secs;
            }
        }

        int studyMinutes7d = focus7d + (int) Math.round(mockSeconds7d / 60.0);
        int studyMinutesPrev7d = focusPrev7d + (int) Math.round(mockSecondsPrev7d / 60.0);
        double avgAccuracy7d = attempted7d > 0 ? Math.round((correct7d * 1000.0 / attempted7d)) / 10.0 : 0.0;
        double avgScorePct7d = tests7d > 0 ? Math.round((pctSum7d / tests7d) * 10.0) / 10.0 : 0.0;

        // 2. Syllabus topic completions (last 7 days & total)
        List<LearnUserTopicProgress> allProgress = topicProgressRepository.findByUserId(userId);
        int topicsCompletedTotal = allProgress.size();
        int topicsCompleted7d = (int) allProgress.stream()
                .filter(p -> p.getCompletedAt() != null && !p.getCompletedAt().isBefore(sevenDaysAgo))
                .count();

        // 3. Strongest & weakest subjects from track attempts
        Map<String, double[]> subjectAccAgg = new LinkedHashMap<>();
        for (LearnTestAttempt att : trackAttempts) {
            if (att.getSubjectStatsJson() == null || att.getSubjectStatsJson().isBlank()) continue;
            try {
                List<Map<String, Object>> stats = objectMapper.readValue(
                        att.getSubjectStatsJson(),
                        new TypeReference<List<Map<String, Object>>>() {}
                );
                for (Map<String, Object> row : stats) {
                    String sub = String.valueOf(row.getOrDefault("subject", "General"));
                    double c = Double.parseDouble(String.valueOf(row.getOrDefault("correct", 0)));
                    double w = Double.parseDouble(String.valueOf(row.getOrDefault("wrong", 0)));
                    double p = Double.parseDouble(String.valueOf(row.getOrDefault("partial", 0)));
                    subjectAccAgg.computeIfAbsent(sub, k -> new double[2]);
                    subjectAccAgg.get(sub)[0] += c + p * 0.5;
                    subjectAccAgg.get(sub)[1] += c + w + p;
                }
            } catch (Exception ignored) {}
        }

        String strongestSubject = null;
        double strongestAcc = -1.0;
        String weakestSubject = null;
        double weakestAcc = 101.0;
        for (Map.Entry<String, double[]> e : subjectAccAgg.entrySet()) {
            double attCnt = e.getValue()[1];
            if (attCnt <= 0) continue;
            double acc = (e.getValue()[0] / attCnt) * 100.0;
            if (acc > strongestAcc) {
                strongestAcc = acc;
                strongestSubject = e.getKey();
            }
            if (acc < weakestAcc) {
                weakestAcc = acc;
                weakestSubject = e.getKey();
            }
        }

        // 4. Locker due & healed mistakes count
        int dueReviewsCount = 0;
        int healedMistakesCount = 0;
        if (lockerItemRepository != null) {
            List<com.devlens.learn.entity.LearnUserLockerItem> lockerItems = lockerItemRepository.findByUserIdOrderByCreatedAtDesc(userId);
            for (com.devlens.learn.entity.LearnUserLockerItem item : lockerItems) {
                int stage = item.getReviewStage() != null ? item.getReviewStage() : 0;
                if (stage >= 4) {
                    healedMistakesCount++;
                } else if (item.getNextReviewAt() == null || !item.getNextReviewAt().isAfter(now)) {
                    dueReviewsCount++;
                }
            }
        }

        Long daysRemaining = user.getTargetExamDate() != null
                ? java.time.temporal.ChronoUnit.DAYS.between(java.time.LocalDate.now(), user.getTargetExamDate())
                : null;

        Map<String, Object> digest = new LinkedHashMap<>();
        digest.put("studentName", user.getFullName() != null ? user.getFullName() : "Student");
        digest.put("examGoal", examGoal);
        digest.put("targetExamDate", user.getTargetExamDate());
        digest.put("daysRemaining", daysRemaining);
        digest.put("xpPoints", user.getTotalXp() != null ? user.getTotalXp() : 0);
        digest.put("studyMinutes7d", studyMinutes7d);
        digest.put("studyMinutesPrev7d", studyMinutesPrev7d);
        digest.put("studyMinutesDelta", studyMinutes7d - studyMinutesPrev7d);
        digest.put("topicsCompleted7d", topicsCompleted7d);
        digest.put("topicsCompletedTotal", topicsCompletedTotal);
        digest.put("testsAttempted7d", tests7d);
        digest.put("testsAttemptedPrev7d", testsPrev7d);
        digest.put("avgAccuracy7d", avgAccuracy7d);
        digest.put("avgScorePct7d", avgScorePct7d);
        digest.put("strongestSubject", strongestSubject);
        digest.put("strongestSubjectAccuracy", strongestSubject != null ? Math.round(strongestAcc * 10.0) / 10.0 : null);
        digest.put("weakestSubject", weakestSubject);
        digest.put("weakestSubjectAccuracy", weakestSubject != null ? Math.round(weakestAcc * 10.0) / 10.0 : null);
        digest.put("dueMistakesCount", dueReviewsCount);
        digest.put("healedMistakesCount", healedMistakesCount);
        digest.put("generatedAt", now);
        return digest;
    }
}
