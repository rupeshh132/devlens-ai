package com.devlens.api.roadmap;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.exception.ResourceNotFoundException;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoadmapService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("pending", "in_progress", "completed");

    private final RoadmapRepository roadmapRepository;
    private final SkillGapAnalysisRepository skillGapRepository;
    private final ResumeRepository resumeRepository;
    private final RepositoryRepository repositoryRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final com.devlens.api.service.GamificationService gamificationService;

    @Transactional
    public Roadmap generateRoadmap(User user, String title) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Roadmap title or target role is required.");
        }
        String cleanTitle = title.trim();

        String gapContext = resolveRoadmapContext(user, cleanTitle);

        String roadmapJson;
        try {
            String rawJson = groqClientService.generateRoadmap(cleanTitle, gapContext);
            roadmapJson = validateAndNormalizeRoadmapJson(rawJson, false);
        } catch (Exception e) {
            log.warn("Groq AI roadmap generation failed for '{}', using cached template fallback: {}", cleanTitle, e.getMessage());
            try {
                roadmapJson = validateAndNormalizeRoadmapJson(devTemplateCache.getRoadmap(cleanTitle), true);
            } catch (Exception fallbackEx) {
                throw new IllegalStateException("Failed to build fallback roadmap JSON", fallbackEx);
            }
        }

        Roadmap roadmap = Roadmap.builder()
                .user(user)
                .title(cleanTitle)
                .roadmapData(roadmapJson)
                .build();

        Roadmap saved = roadmapRepository.save(roadmap);
        gamificationService.awardPoints(user, 15);
        return saved;
    }

    private String resolveRoadmapContext(User user, String cleanTitle) {
        String existingGap = skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)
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
            return devTemplateCache.getSkillGap(cleanTitle);
        }

        StringBuilder profileBuilder = new StringBuilder();
        profileBuilder.append("Target Role: ").append(cleanTitle).append("\n");
        if (hasResume) {
            profileBuilder.append("Candidate Resume:\n").append(latestResume.getParsedText()).append("\n\n");
        }
        if (hasRepos) {
            profileBuilder.append("Connected GitHub / Local Codebase Languages: ")
                    .append(String.join(", ", repoLangs)).append("\n");
        }
        return profileBuilder.toString();
    }

    private String validateAndNormalizeRoadmapJson(String rawJson, boolean isTemplateFallback) throws Exception {
        String cleaned = stripMarkdownFences(rawJson);
        JsonNode root = objectMapper.readTree(cleaned);
        if (!(root instanceof ObjectNode obj)) {
            throw new IllegalArgumentException("Roadmap response is not a JSON object.");
        }
        JsonNode milestonesNode = obj.get("milestones");
        if (!(milestonesNode instanceof ArrayNode rawMilestones) || rawMilestones.isEmpty()) {
            throw new IllegalArgumentException("Roadmap response must include a non-empty milestones array.");
        }

        ArrayNode normalizedMilestones = objectMapper.createArrayNode();
        for (int i = 0; i < rawMilestones.size(); i++) {
            JsonNode item = rawMilestones.get(i);
            if (!(item instanceof ObjectNode milestoneObj)) {
                continue;
            }
            String status = milestoneObj.path("status").asText("pending").trim().toLowerCase();
            if (!ALLOWED_STATUSES.contains(status)) {
                status = "pending";
            }
            milestoneObj.put("status", status);

            if (milestoneObj.path("title").asText("").isBlank()) {
                milestoneObj.put("title", "Milestone " + (normalizedMilestones.size() + 1));
            }
            if (milestoneObj.path("description").asText("").isBlank()) {
                milestoneObj.put("description", "Complete hands-on study and implementation tasks for this phase.");
            }
            if (milestoneObj.path("estimatedTime").asText("").isBlank()) {
                milestoneObj.put("estimatedTime", "Flexible");
            }
            if (!(milestoneObj.get("resources") instanceof ArrayNode)) {
                milestoneObj.set("resources", objectMapper.createArrayNode());
            }
            normalizedMilestones.add(milestoneObj);
        }

        if (normalizedMilestones.isEmpty()) {
            throw new IllegalArgumentException("Roadmap milestones array contained no valid objects.");
        }

        obj.set("milestones", normalizedMilestones);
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

    @Transactional
    public Roadmap updateMilestoneStatus(User user, UUID roadmapId, int milestoneIndex, String rawStatus) {
        Roadmap roadmap = roadmapRepository.findById(roadmapId)
                .orElseThrow(() -> new ResourceNotFoundException("Roadmap not found"));

        if (!roadmap.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("Unauthorized");
        }

        String normalizedStatus = rawStatus != null ? rawStatus.trim().toLowerCase() : "pending";
        if (!ALLOWED_STATUSES.contains(normalizedStatus)) {
            throw new IllegalArgumentException("Invalid milestone status: " + rawStatus);
        }

        try {
            JsonNode root = objectMapper.readTree(roadmap.getRoadmapData());
            if (!(root instanceof ObjectNode obj) || !(obj.get("milestones") instanceof ArrayNode milestones)) {
                throw new IllegalStateException("Roadmap milestones data is invalid");
            }
            if (milestoneIndex < 0 || milestoneIndex >= milestones.size()) {
                throw new IllegalArgumentException("Invalid milestone index: " + milestoneIndex);
            }

            JsonNode targetNode = milestones.get(milestoneIndex);
            if (targetNode instanceof ObjectNode milestoneObj) {
                String prevStatus = milestoneObj.path("status").asText("pending");
                milestoneObj.put("status", normalizedStatus);
                roadmap.setRoadmapData(objectMapper.writeValueAsString(obj));
                Roadmap saved = roadmapRepository.save(roadmap);
                if (!"completed".equals(prevStatus) && "completed".equals(normalizedStatus)) {
                    gamificationService.awardPoints(user, 5);
                }
                return saved;
            }
            throw new IllegalStateException("Milestone entry is not an object");
        } catch (IllegalArgumentException | IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Failed to update milestone status: " + e.getMessage(), e);
        }
    }

    public Roadmap getLatestRoadmap(User user) {
        return roadmapRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .orElseThrow(() -> new ResourceNotFoundException("No roadmap found."));
    }
}
