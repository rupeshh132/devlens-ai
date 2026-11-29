package com.devlens.api.roadmap;

import com.devlens.api.entity.User;
import com.devlens.api.exception.ResourceNotFoundException;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoadmapService {

    private static final Set<String> ALLOWED_STATUSES = Set.of("pending", "in_progress", "completed");

    private final RoadmapRepository roadmapRepository;
    private final SkillGapAnalysisRepository skillGapRepository;
    private final GroqClientService groqClientService;
    private final DevTemplateCache devTemplateCache;
    private final ObjectMapper objectMapper;
    private final com.devlens.api.service.GamificationService gamificationService;

    @Transactional
    public Roadmap generateRoadmap(User user, String title) {
        String gapContext = skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)
                .map(SkillGapAnalysis::getGapReport)
                .orElseGet(() -> devTemplateCache.getSkillGap(title));

        String roadmapJson;
        try {
            roadmapJson = groqClientService.generateRoadmap(title, gapContext);
            objectMapper.readTree(roadmapJson);
        } catch (Exception e) {
            log.warn("Groq AI roadmap generation failed for '{}', using cached template fallback: {}", title, e.getMessage());
            roadmapJson = devTemplateCache.getRoadmap(title);
        }

        Roadmap roadmap = Roadmap.builder()
                .user(user)
                .title(title)
                .roadmapData(roadmapJson)
                .build();

        Roadmap saved = roadmapRepository.save(roadmap);
        gamificationService.awardPoints(user, 15);
        return saved;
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
