package com.devlens.api.interview;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class CuratedInterviewBankService {

    private final ObjectMapper objectMapper;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BankQuestion {
        private String question;
        private String expectedAnswer;
        private String difficulty;
        private String round;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DsaProblem {
        private String id;
        private String title;
        private String pattern;
        private String difficulty;
        private String question;
        private String hint;
        private String starterJava;
        private String starterPython;
        private String starterJs;
        private String expectedAnswer;
    }

    private static class RoleBank {
        String id;
        List<String> aliases = new ArrayList<>();
        List<BankQuestion> questions = new ArrayList<>();
    }

    private final List<RoleBank> roleBanks = new ArrayList<>();
    private final Map<String, RoleBank> banksById = new LinkedHashMap<>();
    private final List<DsaProblem> dsaProblems = new ArrayList<>();

    @PostConstruct
    public synchronized void loadBank() {
        if (roleBanks.isEmpty()) {
            loadRoleBank();
        }
        if (dsaProblems.isEmpty()) {
            loadDsaBank();
        }
    }

    private void loadRoleBank() {
        try (InputStream is = new ClassPathResource("interview-bank.json").getInputStream()) {
            JsonNode root = objectMapper.readTree(is);
            JsonNode rolesNode = root.path("roles");
            if (rolesNode.isArray()) {
                for (JsonNode rNode : rolesNode) {
                    RoleBank bank = new RoleBank();
                    bank.id = rNode.path("id").asText("");
                    JsonNode aliases = rNode.path("aliases");
                    if (aliases.isArray()) {
                        aliases.forEach(a -> bank.aliases.add(a.asText("").toLowerCase(Locale.ROOT)));
                    }
                    JsonNode qNode = rNode.path("questions");
                    if (qNode.isArray()) {
                        for (JsonNode item : qNode) {
                            BankQuestion q = new BankQuestion(
                                    item.path("question").asText("").trim(),
                                    item.path("expectedAnswer").asText("").trim(),
                                    item.path("difficulty").asText("Medium").trim(),
                                    item.path("round").asText("Core Internals").trim()
                            );
                            if (!q.getQuestion().isBlank()) {
                                bank.questions.add(q);
                            }
                        }
                    }
                    if (!bank.id.isBlank() && !bank.questions.isEmpty()) {
                        roleBanks.add(bank);
                        banksById.put(bank.id, bank);
                    }
                }
            }
            log.info("Loaded curated interview bank with {} role tracks", roleBanks.size());
        } catch (Exception e) {
            log.error("Failed to load interview-bank.json: {}", e.getMessage());
        }
    }

    private void loadDsaBank() {
        try (InputStream is = new ClassPathResource("dsa-bank.json").getInputStream()) {
            JsonNode root = objectMapper.readTree(is);
            JsonNode arr = root.path("problems");
            if (arr.isArray()) {
                for (JsonNode p : arr) {
                    DsaProblem problem = new DsaProblem(
                            p.path("id").asText("").trim(),
                            p.path("title").asText("").trim(),
                            p.path("pattern").asText("Arrays & Hashing").trim(),
                            p.path("difficulty").asText("Medium").trim(),
                            p.path("question").asText("").trim(),
                            p.path("hint").asText("").trim(),
                            p.path("starterJava").asText("").trim(),
                            p.path("starterPython").asText("").trim(),
                            p.path("starterJs").asText("").trim(),
                            p.path("expectedAnswer").asText("").trim()
                    );
                    if (!problem.getQuestion().isBlank()) {
                        dsaProblems.add(problem);
                    }
                }
            }
            log.info("Loaded {} curated LeetCode-style DSA problems", dsaProblems.size());
        } catch (Exception e) {
            log.error("Failed to load dsa-bank.json: {}", e.getMessage());
        }
    }

    public boolean hasCuratedRoleMatch(String targetRole) {
        loadBank();
        return findMatchingBank(targetRole) != null;
    }

    public List<BankQuestion> selectQuestions(
            String targetRole,
            String roundFocus,
            Integer practiceSet,
            int count,
            Set<String> previouslyAskedQuestions) {
        loadBank();
        int safeCount = Math.max(1, Math.min(60, count));
        String cleanRound = normalizeRound(roundFocus);

        RoleBank matched = findMatchingBank(targetRole);
        List<BankQuestion> candidatePool = new ArrayList<>();
        Set<String> seenQuestions = new LinkedHashSet<>();

        if (matched != null) {
            for (BankQuestion q : matched.questions) {
                if (seenQuestions.add(q.getQuestion().toLowerCase(Locale.ROOT))) {
                    candidatePool.add(q);
                }
            }
        }

        // Expand pool cleanly using Software Engineer + Full Stack + other role questions so 25/50/60Q test series never run short
        RoleBank generalSwe = banksById.get("software-engineer");
        if (generalSwe != null) {
            for (BankQuestion q : generalSwe.questions) {
                if (seenQuestions.add(q.getQuestion().toLowerCase(Locale.ROOT))) {
                    candidatePool.add(q);
                }
            }
        }
        if (candidatePool.size() < safeCount) {
            for (RoleBank rb : roleBanks) {
                for (BankQuestion q : rb.questions) {
                    if (seenQuestions.add(q.getQuestion().toLowerCase(Locale.ROOT))) {
                        candidatePool.add(q);
                    }
                }
            }
        }

        // When user requests large sets (25-60 Qs) or DSA & Logic, also draw from DSA bank so all 50-60 questions are distinct
        if ((safeCount > 15 || "DSA & Logic".equalsIgnoreCase(cleanRound)) && !dsaProblems.isEmpty()) {
            for (DsaProblem dp : dsaProblems) {
                String formattedQ = dp.getTitle() + ": " + dp.getQuestion();
                if (seenQuestions.add(formattedQ.toLowerCase(Locale.ROOT))) {
                    candidatePool.add(new BankQuestion(
                            formattedQ,
                            dp.getExpectedAnswer(),
                            dp.getDifficulty(),
                            "DSA & Logic"
                    ));
                }
            }
        }

        if (candidatePool.isEmpty()) {
            return List.of();
        }

        List<BankQuestion> roundFiltered = candidatePool;
        if (!"All Rounds".equalsIgnoreCase(cleanRound)) {
            List<BankQuestion> exactRound = candidatePool.stream()
                    .filter(q -> cleanRound.equalsIgnoreCase(q.getRound()))
                    .toList();
            if (!exactRound.isEmpty()) {
                roundFiltered = new ArrayList<>(exactRound);
                if (roundFiltered.size() < safeCount) {
                    Set<String> used = new LinkedHashSet<>();
                    roundFiltered.forEach(q -> used.add(q.getQuestion()));
                    for (BankQuestion q : candidatePool) {
                        if (used.add(q.getQuestion())) {
                            roundFiltered.add(q);
                        }
                    }
                }
            }
        }

        if (practiceSet != null && practiceSet >= 1) {
            int offset = ((practiceSet - 1) * safeCount) % roundFiltered.size();
            List<BankQuestion> rotated = new ArrayList<>(roundFiltered.size());
            for (int i = 0; i < roundFiltered.size(); i++) {
                rotated.add(roundFiltered.get((offset + i) % roundFiltered.size()));
            }
            return rotated.subList(0, Math.min(safeCount, rotated.size()));
        }

        Set<String> askedLower = new LinkedHashSet<>();
        if (previouslyAskedQuestions != null) {
            previouslyAskedQuestions.forEach(q -> {
                if (q != null) askedLower.add(q.trim().toLowerCase(Locale.ROOT));
            });
        }

        List<BankQuestion> unseen = new ArrayList<>();
        List<BankQuestion> seen = new ArrayList<>();
        for (BankQuestion q : roundFiltered) {
            if (askedLower.contains(q.getQuestion().trim().toLowerCase(Locale.ROOT))) {
                seen.add(q);
            } else {
                unseen.add(q);
            }
        }
        Collections.shuffle(unseen);
        Collections.shuffle(seen);

        List<BankQuestion> ordered = new ArrayList<>(unseen.size() + seen.size());
        ordered.addAll(unseen);
        ordered.addAll(seen);
        return ordered.subList(0, Math.min(safeCount, ordered.size()));
    }

    public List<DsaProblem> selectDsaProblems(
            String patternFilter,
            String difficultyFilter,
            Integer practiceSet,
            int count,
            Set<String> previouslyAskedQuestions) {
        loadBank();
        if (dsaProblems.isEmpty()) {
            return List.of();
        }
        int safeCount = Math.max(1, Math.min(60, count));

        List<DsaProblem> filtered = new ArrayList<>(dsaProblems);
        if (patternFilter != null && !patternFilter.isBlank()
                && !patternFilter.toLowerCase(Locale.ROOT).contains("all")) {
            String targetPattern = patternFilter.trim().toLowerCase(Locale.ROOT);
            List<DsaProblem> byPattern = filtered.stream()
                    .filter(p -> p.getPattern().toLowerCase(Locale.ROOT).contains(targetPattern)
                            || targetPattern.contains(p.getPattern().toLowerCase(Locale.ROOT)))
                    .toList();
            if (!byPattern.isEmpty()) {
                filtered = new ArrayList<>(byPattern);
            }
        }

        if (difficultyFilter != null && !difficultyFilter.isBlank()
                && !"All".equalsIgnoreCase(difficultyFilter.trim())) {
            String diff = difficultyFilter.trim();
            List<DsaProblem> byDiff = filtered.stream()
                    .filter(p -> diff.equalsIgnoreCase(p.getDifficulty()))
                    .toList();
            if (!byDiff.isEmpty()) {
                filtered = new ArrayList<>(byDiff);
            }
        }

        if (practiceSet != null && practiceSet >= 1) {
            int offset = ((practiceSet - 1) * safeCount) % filtered.size();
            List<DsaProblem> rotated = new ArrayList<>(filtered.size());
            for (int i = 0; i < filtered.size(); i++) {
                rotated.add(filtered.get((offset + i) % filtered.size()));
            }
            return rotated.subList(0, Math.min(safeCount, rotated.size()));
        }

        Set<String> askedLower = new LinkedHashSet<>();
        if (previouslyAskedQuestions != null) {
            previouslyAskedQuestions.forEach(q -> {
                if (q != null) askedLower.add(q.trim().toLowerCase(Locale.ROOT));
            });
        }

        List<DsaProblem> unseen = new ArrayList<>();
        List<DsaProblem> seen = new ArrayList<>();
        for (DsaProblem p : filtered) {
            String key = p.getQuestion().trim().toLowerCase(Locale.ROOT);
            if (askedLower.contains(key)) {
                seen.add(p);
            } else {
                unseen.add(p);
            }
        }
        // Keep a balanced spread across patterns when requesting Fresh Mix
        if (patternFilter == null || patternFilter.toLowerCase(Locale.ROOT).contains("all")) {
            Collections.shuffle(unseen);
        }
        List<DsaProblem> ordered = new ArrayList<>(unseen.size() + seen.size());
        ordered.addAll(unseen);
        ordered.addAll(seen);
        return ordered.subList(0, Math.min(safeCount, ordered.size()));
    }

    private RoleBank findMatchingBank(String targetRole) {
        if (targetRole == null || targetRole.isBlank()) {
            return banksById.get("software-engineer");
        }
        String lower = targetRole.trim().toLowerCase(Locale.ROOT);
        for (RoleBank bank : roleBanks) {
            for (String alias : bank.aliases) {
                if (lower.contains(alias)) {
                    return bank;
                }
            }
        }
        return null;
    }

    private String normalizeRound(String roundFocus) {
        if (roundFocus == null || roundFocus.isBlank() || roundFocus.toLowerCase(Locale.ROOT).contains("all")) {
            return "All Rounds";
        }
        return roundFocus.trim();
    }
}
