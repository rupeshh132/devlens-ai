package com.devlens.api.skillgap;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.resume.Resume;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.service.GamificationService;
import com.devlens.api.service.GroqClientService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class SkillGapService {

    private final SkillGapAnalysisRepository skillGapRepository;
    private final ResumeRepository resumeRepository;
    private final RepositoryRepository repositoryRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final GamificationService gamificationService;

    @Transactional
    public SkillGapAnalysis analyzeSkillGap(User user, String targetRole) {
        if (targetRole == null || targetRole.isBlank()) {
            throw new IllegalArgumentException("Target role is required.");
        }
        String cleanRole = targetRole.trim();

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

        String usedSource;
        if (hasResume && hasRepos) usedSource = "resume_and_repositories";
        else if (hasResume) usedSource = "resume";
        else if (hasRepos) usedSource = "repositories";
        else usedSource = "template";

        boolean isTemplateFallback = false;
        String gapReportJson;

        if (hasResume || hasRepos) {
            StringBuilder profileBuilder = new StringBuilder();
            if (hasResume) {
                profileBuilder.append("Candidate Resume:\n").append(latestResume.getParsedText()).append("\n\n");
            }
            if (hasRepos) {
                profileBuilder.append("Connected GitHub / Local Codebase Languages: ")
                        .append(String.join(", ", repoLangs)).append("\n");
            }

            try {
                gapReportJson = groqClientService.analyzeSkillGap(profileBuilder.toString(), cleanRole);
                gapReportJson = validateAndTagReportJson(gapReportJson, usedSource, false);
            } catch (Exception e) {
                log.warn("Groq AI skill gap call failed for user {}, using template fallback: {}", user.getId(), e.getMessage());
                gapReportJson = validateAndTagReportJson(devTemplateCache.getSkillGap(cleanRole), "template", true);
                isTemplateFallback = true;
            }
        } else {
            log.info("No resume or connected codebase languages found for user {}, serving template skill gap for {}",
                    user.getId(), cleanRole);
            gapReportJson = validateAndTagReportJson(devTemplateCache.getSkillGap(cleanRole), "template", true);
            isTemplateFallback = true;
        }

        if (isTemplateFallback) {
            log.debug("Served template fallback skill gap for user {} role {}", user.getId(), cleanRole);
        }

        SkillGapAnalysis analysis = SkillGapAnalysis.builder()
                .user(user)
                .targetRole(cleanRole)
                .gapReport(gapReportJson)
                .build();

        SkillGapAnalysis saved = skillGapRepository.save(analysis);
        gamificationService.awardPoints(user, 10);
        return saved;
    }

    private String validateAndTagReportJson(String rawJson, String usedSource, boolean templateFallback) {
        try {
            String cleaned = rawJson == null ? "" : rawJson.trim();
            if (cleaned.startsWith("```json")) cleaned = cleaned.substring(7).trim();
            if (cleaned.startsWith("```")) cleaned = cleaned.substring(3).trim();
            if (cleaned.endsWith("```")) cleaned = cleaned.substring(0, cleaned.length() - 3).trim();

            JsonNode node = objectMapper.readTree(cleaned);
            if (node instanceof ObjectNode obj) {
                obj.put("usedSource", usedSource);
                obj.put("isTemplateFallback", templateFallback);
                return objectMapper.writeValueAsString(obj);
            }
            throw new IllegalStateException("Skill gap JSON root is not an object");
        } catch (Exception e) {
            throw new RuntimeException("Invalid JSON returned for skill gap report: " + e.getMessage(), e);
        }
    }

    public SkillGapAnalysis getLatestAnalysis(User user) {
        return skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .orElseThrow(() -> new com.devlens.api.exception.ResourceNotFoundException("No skill gap analysis found."));
    }
}
