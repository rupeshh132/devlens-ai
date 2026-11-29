package com.devlens.api.scanner;

import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryProvider;
import com.devlens.api.entity.Vulnerability;
import com.devlens.api.integration.git.GitCloneService;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.VulnerabilityRepository;
import com.devlens.api.rule.RuleResult;
import com.devlens.api.rule.RuleSeverity;
import com.devlens.api.service.GroqClientService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScannerService {

    private static final int MAX_HOTSPOT_PROMPT_CHARS = 12000;
    private static final int MAX_HOTSPOT_FILES = 6;
    private static final int MAX_FILE_EXCERPT_CHARS = 1500;
    private static final int MAX_STATIC_VULNS_SAVED = 40;

    private static final Set<String> SOURCE_EXTENSIONS = Set.of(
            "java", "ts", "tsx", "js", "jsx", "py", "go", "rs", "kt", "cs", "php", "rb", "sql", "yml", "yaml"
    );

    private static final Set<String> MANIFEST_FILES = Set.of(
            "package.json", "pom.xml", "build.gradle", "build.gradle.kts", "requirements.txt", "pyproject.toml", "go.mod", "dockerfile"
    );

    private final FileScanner fileScanner;
    private final GroqClientService groqClientService;
    private final ObjectMapper objectMapper;
    private final AnalysisJobRepository jobRepository;
    private final RepositoryRepository repositoryRepository;
    private final VulnerabilityRepository vulnerabilityRepository;
    private final GitCloneService gitCloneService;

    private record HotspotCandidate(String relativePath, int riskScore, String content) {}

    @Transactional
    public ScanResult scanWorkspace(ScanContext context) {
        log.info("Starting hybrid code scan for repository {} in workspace {}",
                context.getRepositoryId(), context.getWorkspacePath());

        ScanResult result = new ScanResult();
        AnalysisJob job = jobRepository.findById(context.getJobId()).orElseThrow();
        Repository repository = job.getRepository();
        String headSha = context.getCommitSha();
        job.setCommitSha(headSha);

        // 1. Incremental Commit-SHA Cache Check (Zero LLM Token Cost on unchanged commits)
        if (headSha != null && !headSha.isBlank()) {
            Optional<AnalysisJob> cachedJobOpt = jobRepository.findByRepositoryId(repository.getId()).stream()
                    .filter(prev -> !prev.getId().equals(job.getId())
                            && prev.getStatus() == AnalysisJobStatus.COMPLETED
                            && headSha.equals(prev.getCommitSha())
                            && prev.getScore() != null)
                    .max(Comparator.comparing(j -> j.getCompletedAt() != null ? j.getCompletedAt() : j.getCreatedAt()));

            if (cachedJobOpt.isPresent()) {
                AnalysisJob cached = cachedJobOpt.get();
                log.info("Commit-SHA cache hit for repository {} at commit {}. Skipping AI call (0 tokens).",
                        repository.getId(), headSha);
                job.setScore(cached.getScore());
                job.setSummary(cached.getSummary());
                job.setTotalFiles(cached.getTotalFiles());
                job.setTotalLines(cached.getTotalLines());
                job.setAiTokensUsed(0);
                job.setAnalysisMode("CACHED");
                jobRepository.save(job);

                List<Vulnerability> prevVulns = vulnerabilityRepository.findByAnalysisJobId(cached.getId());
                for (Vulnerability v : prevVulns) {
                    vulnerabilityRepository.save(Vulnerability.builder()
                            .analysisJob(job)
                            .filePath(v.getFilePath())
                            .lineNumber(v.getLineNumber())
                            .severity(v.getSeverity())
                            .description(v.getDescription())
                            .suggestedFix(v.getSuggestedFix())
                            .build());
                }

                if (cached.getTotalFiles() != null) result.setTotalFiles(cached.getTotalFiles());
                if (cached.getTotalLines() != null) result.setTotalLines(cached.getTotalLines());
                return result;
            }
        }

        Path startPath = context.getWorkspacePath();
        if (startPath == null || !Files.exists(startPath) || !Files.isDirectory(startPath)) {
            log.error("Workspace path does not exist or is not a directory: {}", startPath);
            job.setScore(0.0);
            job.setSummary("Workspace directory not available for scanning.");
            job.setAnalysisMode("STATIC_FALLBACK");
            jobRepository.save(job);
            return result;
        }

        // Determine changed files from last completed commit (if available) to prioritize hotspot selection
        Set<String> changedPaths = null;
        if (headSha != null && repository.getProvider() != RepositoryProvider.LOCAL) {
            Optional<String> lastCompletedSha = jobRepository.findByRepositoryId(repository.getId()).stream()
                    .filter(prev -> !prev.getId().equals(job.getId())
                            && prev.getStatus() == AnalysisJobStatus.COMPLETED
                            && prev.getCommitSha() != null
                            && !prev.getCommitSha().equals(headSha))
                    .max(Comparator.comparing(j -> j.getCompletedAt() != null ? j.getCompletedAt() : j.getCreatedAt()))
                    .map(AnalysisJob::getCommitSha);
            if (lastCompletedSha.isPresent()) {
                changedPaths = gitCloneService.getChangedFiles(repository.getId(), lastCompletedSha.get(), headSha);
            }
        }

        // Map local rule hits per file so hotspot extractor boosts flagged files
        List<RuleResult> staticFindings = context.getStaticFindings() != null ? context.getStaticFindings() : List.of();
        Map<String, Integer> ruleHitCounts = new HashMap<>();
        for (RuleResult ruleResult : staticFindings) {
            if (ruleResult.getFilePath() != null) {
                ruleHitCounts.merge(ruleResult.getFilePath().replace('\\', '/'), 1, Integer::sum);
            }
        }

        List<HotspotCandidate> candidates = new ArrayList<>();
        List<String> manifestSummaries = new ArrayList<>();
        List<String> structurePreview = new ArrayList<>();

        final Set<String> finalChangedPaths = changedPaths;
        try (Stream<Path> stream = Files.walk(startPath)) {
            stream.filter(Files::isRegularFile)
                    .filter(path -> !IgnoreRules.shouldIgnore(startPath.relativize(path)))
                    .forEach(file -> {
                        FileScanResult fileResult = fileScanner.scanFile(file);
                        result.addFileResult(fileResult);

                        String relPath = startPath.relativize(file).toString().replace('\\', '/');
                        if (structurePreview.size() < 35) {
                            structurePreview.add(relPath);
                        }

                        String fileNameLower = file.getFileName().toString().toLowerCase();
                        if (MANIFEST_FILES.contains(fileNameLower) && manifestSummaries.size() < 4) {
                            try {
                                String manifestText = Files.readString(file);
                                if (manifestText.length() > 1000) {
                                    manifestText = manifestText.substring(0, 1000) + "...";
                                }
                                manifestSummaries.add("MANIFEST " + relPath + ":\n" + manifestText);
                            } catch (Exception ignored) {}
                        }

                        String ext = getExtension(fileNameLower);
                        if (SOURCE_EXTENSIONS.contains(ext)) {
                            int risk = scoreFileRisk(relPath, ruleHitCounts.getOrDefault(relPath, 0),
                                    finalChangedPaths != null && finalChangedPaths.contains(relPath));
                            if (risk > 0 || candidates.size() < 20) {
                                try {
                                    String content = Files.readString(file);
                                    if (!content.isBlank()) {
                                        String trimmed = compactCodeSnippet(content, MAX_FILE_EXCERPT_CHARS);
                                        candidates.add(new HotspotCandidate(relPath, risk, trimmed));
                                    }
                                } catch (Exception ignored) {}
                            }
                        }
                    });
        } catch (IOException e) {
            log.error("Failed to walk workspace directory: {}", startPath, e);
        }

        // Persist detected language back onto repository if unset
        if (repository.getLanguage() == null || repository.getLanguage().isBlank()
                || "Unknown".equalsIgnoreCase(repository.getLanguage())
                || "Not Detected".equalsIgnoreCase(repository.getLanguage())) {
            String topLanguage = result.getLanguageDistribution().entrySet().stream()
                    .filter(e -> !"Binary".equalsIgnoreCase(e.getKey()) && !"Text".equalsIgnoreCase(e.getKey())
                            && !"JSON".equalsIgnoreCase(e.getKey()) && !"Markdown".equalsIgnoreCase(e.getKey())
                            && !"YAML".equalsIgnoreCase(e.getKey()) && !"XML".equalsIgnoreCase(e.getKey()))
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse(null);
            if (topLanguage != null) {
                repository.setLanguage(topLanguage);
                repositoryRepository.save(repository);
            }
        }

        job.setTotalFiles((int) result.getTotalFiles());
        job.setTotalLines(result.getTotalLines());

        // 2. Save Local Static Rule Findings cleanly (prioritized by severity)
        List<Vulnerability> savedStaticVulns = persistStaticFindings(job, staticFindings);
        double baselineScore = computeStaticBaselineScore(staticFindings, result.getTotalFiles());
        String baselineSummary = buildStaticSummary(result, staticFindings, changedPaths != null);

        // 3. Build compact hotspot digest (<= 12,000 chars) & run resilient AI analysis
        if (candidates.isEmpty() && manifestSummaries.isEmpty()) {
            job.setScore(baselineScore);
            job.setSummary(baselineSummary);
            job.setAiTokensUsed(0);
            job.setAnalysisMode("STATIC_FALLBACK");
            jobRepository.save(job);
            return result;
        }

        String compactDigest = buildHotspotDigest(result, structurePreview, manifestSummaries, staticFindings, candidates, changedPaths);
        boolean isProUser = repository.getUser() != null && (
                "ADMIN".equalsIgnoreCase(String.valueOf(repository.getUser().getRole())) ||
                String.valueOf(repository.getUser().getSubscriptionPlan()).toUpperCase().contains("PRO"));

        try {
            GroqClientService.GroqCallResult aiCall = groqClientService.analyzeCodeWithUsage(compactDigest, isProUser);
            JsonNode root = objectMapper.readTree(aiCall.getContent());

            double aiScore = root.has("score") ? root.get("score").asDouble(baselineScore) : baselineScore;
            double blendedScore = Math.round(((aiScore * 0.7) + (baselineScore * 0.3)) * 10.0) / 10.0;
            String aiSummary = root.path("summary").asText("").trim();

            job.setScore(Math.max(0.0, Math.min(100.0, blendedScore)));
            job.setSummary(aiSummary.isBlank() ? baselineSummary : aiSummary);
            job.setAiTokensUsed(aiCall.getTotalTokens());
            job.setAnalysisMode(changedPaths != null ? "DELTA" : "HYBRID");
            jobRepository.save(job);

            Set<String> existingKeys = savedStaticVulns.stream()
                    .map(v -> v.getFilePath() + ":" + v.getLineNumber())
                    .collect(Collectors.toSet());

            if (root.has("vulnerabilities") && root.get("vulnerabilities").isArray()) {
                for (JsonNode vulnNode : root.get("vulnerabilities")) {
                    String path = vulnNode.path("filePath").asText("Unknown");
                    int line = vulnNode.path("lineNumber").asInt(0);
                    String key = path + ":" + line;
                    if (!existingKeys.add(key)) {
                        continue;
                    }
                    vulnerabilityRepository.save(Vulnerability.builder()
                            .analysisJob(job)
                            .filePath(path)
                            .lineNumber(line)
                            .severity(normalizeSeverity(vulnNode.path("severity").asText("INFO")))
                            .description(vulnNode.path("description").asText("No description"))
                            .suggestedFix(vulnNode.path("suggestedFix").asText(""))
                            .build());
                }
            }
        } catch (Exception e) {
            // Resilient fallback: static analysis + metrics still complete cleanly without failing the job!
            log.warn("AI hotspot review unavailable ({}). Completing job {} using STATIC_FALLBACK.", e.getMessage(), job.getId());
            job.setScore(baselineScore);
            job.setSummary(baselineSummary + " (Completed with deterministic static engine; AI deep review skipped.)");
            job.setAiTokensUsed(0);
            job.setAnalysisMode("STATIC_FALLBACK");
            jobRepository.save(job);
        }

        log.info("Finished hybrid scan for repository {}. Files: {}, Lines: {}, Mode: {}, Tokens: {}",
                context.getRepositoryId(), result.getTotalFiles(), result.getTotalLines(),
                job.getAnalysisMode(), job.getAiTokensUsed());

        return result;
    }

    private List<Vulnerability> persistStaticFindings(AnalysisJob job, List<RuleResult> findings) {
        if (findings == null || findings.isEmpty()) {
            return List.of();
        }
        List<RuleResult> prioritized = findings.stream()
                .sorted(Comparator.comparingInt((RuleResult r) -> severityRank(r.getSeverity())).reversed())
                .limit(MAX_STATIC_VULNS_SAVED)
                .toList();

        List<Vulnerability> saved = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (RuleResult r : prioritized) {
            String filePath = r.getFilePath() != null ? r.getFilePath() : "Unknown";
            String key = r.getRuleId() + ":" + filePath + ":" + r.getLineNumber();
            if (!seen.add(key)) continue;

            Vulnerability vuln = Vulnerability.builder()
                    .analysisJob(job)
                    .filePath(filePath)
                    .lineNumber(r.getLineNumber())
                    .severity(mapRuleSeverity(r.getSeverity()))
                    .description("[" + r.getRuleId() + "] " + r.getMessage())
                    .suggestedFix(suggestedFixForRule(r.getRuleId()))
                    .build();
            saved.add(vulnerabilityRepository.save(vuln));
        }
        return saved;
    }

    private double computeStaticBaselineScore(List<RuleResult> findings, long totalFiles) {
        if (totalFiles == 0) return 50.0;
        double penalty = 0.0;
        if (findings != null) {
            for (RuleResult r : findings) {
                if (r.getSeverity() == null) continue;
                switch (r.getSeverity()) {
                    case CRITICAL -> penalty += 8.0;
                    case HIGH -> penalty += 5.0;
                    case MEDIUM -> penalty += 2.5;
                    case LOW -> penalty += 1.0;
                    case INFO -> penalty += 0.25;
                }
            }
        }
        double score = Math.max(25.0, Math.min(98.0, 98.0 - Math.min(penalty, 73.0)));
        return Math.round(score * 10.0) / 10.0;
    }

    private String buildStaticSummary(ScanResult result, List<RuleResult> findings, boolean deltaMode) {
        String topLangs = result.getLanguageDistribution().entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(3)
                .map(e -> e.getKey() + " (" + e.getValue() + ")")
                .collect(Collectors.joining(", "));
        if (topLangs.isBlank()) topLangs = "Mixed";

        long highCount = findings.stream()
                .filter(f -> f.getSeverity() == RuleSeverity.CRITICAL || f.getSeverity() == RuleSeverity.HIGH)
                .count();
        long mediumCount = findings.stream().filter(f -> f.getSeverity() == RuleSeverity.MEDIUM).count();

        return String.format("%sScanned %d files (%d lines) across %s. Detected %d local static rule findings (%d high/critical, %d medium).",
                deltaMode ? "Incremental diff scan: " : "",
                result.getTotalFiles(), result.getTotalLines(), topLangs,
                findings.size(), highCount, mediumCount);
    }

    private String buildHotspotDigest(
            ScanResult result,
            List<String> structurePreview,
            List<String> manifests,
            List<RuleResult> staticFindings,
            List<HotspotCandidate> candidates,
            Set<String> changedPaths) {

        StringBuilder sb = new StringBuilder();
        sb.append("=== REPO METRICS ===\n")
          .append("Files: ").append(result.getTotalFiles())
          .append(", Lines: ").append(result.getTotalLines())
          .append(", Languages: ").append(result.getLanguageDistribution()).append("\n");

        if (changedPaths != null && !changedPaths.isEmpty()) {
            sb.append("Changed Since Last Scan: ").append(changedPaths.stream().limit(12).collect(Collectors.joining(", "))).append("\n");
        }

        sb.append("Sample Structure: ").append(String.join(", ", structurePreview)).append("\n");

        if (!staticFindings.isEmpty()) {
            Map<String, Long> byRule = staticFindings.stream()
                    .collect(Collectors.groupingBy(RuleResult::getRuleId, Collectors.counting()));
            sb.append("Local Rule Hits Already Recorded: ").append(byRule).append("\n");
        }

        for (String manifest : manifests) {
            if (sb.length() + manifest.length() < 4000) {
                sb.append("\n").append(manifest).append("\n");
            }
        }

        sb.append("\n=== TOP RISK-RANKED CODE EXCERPTS ===\n");
        candidates.stream()
                .sorted(Comparator.comparingInt(HotspotCandidate::riskScore).reversed())
                .limit(MAX_HOTSPOT_FILES)
                .forEach(c -> {
                    String block = "\n--- FILE: " + c.relativePath() + " (risk=" + c.riskScore() + ") ---\n" + c.content() + "\n";
                    if (sb.length() + block.length() <= MAX_HOTSPOT_PROMPT_CHARS) {
                        sb.append(block);
                    }
                });

        if (sb.length() > MAX_HOTSPOT_PROMPT_CHARS) {
            return sb.substring(0, MAX_HOTSPOT_PROMPT_CHARS);
        }
        return sb.toString();
    }

    private int scoreFileRisk(String relPath, int ruleHits, boolean changedInCommit) {
        String lower = relPath.toLowerCase();
        int score = ruleHits * 15 + (changedInCommit ? 30 : 0);
        if (lower.contains("auth") || lower.contains("security") || lower.contains("jwt")
                || lower.contains("payment") || lower.contains("webhook")) score += 35;
        if (lower.contains("controller") || lower.contains("route") || lower.contains("api/")
                || lower.contains("middleware")) score += 25;
        if (lower.contains("service") || lower.contains("repository") || lower.contains("sql")
                || lower.contains("db") || lower.contains("config")) score += 15;
        if (lower.contains("test") || lower.contains("spec") || lower.contains("mock")) score -= 20;
        return score;
    }

    private String compactCodeSnippet(String content, int maxChars) {
        if (content.length() <= maxChars) return content;
        return content.substring(0, maxChars) + "\n/* ... truncated for token efficiency ... */";
    }

    private String getExtension(String fileName) {
        int dot = fileName.lastIndexOf('.');
        return (dot > 0 && dot < fileName.length() - 1) ? fileName.substring(dot + 1) : "";
    }

    private int severityRank(RuleSeverity sev) {
        if (sev == null) return 0;
        return switch (sev) {
            case CRITICAL -> 5;
            case HIGH -> 4;
            case MEDIUM -> 3;
            case LOW -> 2;
            case INFO -> 1;
        };
    }

    private String mapRuleSeverity(RuleSeverity sev) {
        if (sev == null) return "INFO";
        return switch (sev) {
            case CRITICAL, HIGH -> "HIGH";
            case MEDIUM -> "MEDIUM";
            case LOW -> "LOW";
            case INFO -> "INFO";
        };
    }

    private String normalizeSeverity(String raw) {
        if (raw == null) return "INFO";
        String up = raw.trim().toUpperCase();
        return switch (up) {
            case "CRITICAL", "HIGH" -> "HIGH";
            case "MEDIUM" -> "MEDIUM";
            case "LOW" -> "LOW";
            default -> "INFO";
        };
    }

    private String suggestedFixForRule(String ruleId) {
        if (ruleId == null) return "";
        return switch (ruleId) {
            case "HARDCODED_SECRET" -> "Move credentials/keys to environment variables or a secrets manager (never commit literals).";
            case "EMPTY_CATCH" -> "Log the error with context or rethrow a domain-specific exception instead of swallowing it silently.";
            case "LARGE_CLASS" -> "Split responsibilities into smaller cohesive services or components.";
            case "LONG_METHOD" -> "Extract logical sub-steps into small, well-named helper functions.";
            case "TODO_COMMENT" -> "Track pending work as an issue and resolve before production release.";
            default -> "Review flagged location and apply defensive coding best practices.";
        };
    }
}
