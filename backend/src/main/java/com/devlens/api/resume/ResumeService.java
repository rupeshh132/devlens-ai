package com.devlens.api.resume;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import com.devlens.api.service.GroqClientService;
import com.devlens.api.exception.AiRateLimitException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeService {

    private static final long MAX_RESUME_BYTES = 5L * 1024 * 1024;
    private static final String DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final RepositoryRepository repositoryRepository;
    private final GroqClientService groqClientService;
    private final ObjectMapper objectMapper;
    private final com.devlens.api.service.GamificationService gamificationService;
    
    // Tika is thread-safe and can be reused
    private final Tika tika = new Tika();

    private void validateResumeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }
        if (file.getSize() > MAX_RESUME_BYTES) {
            throw new IllegalArgumentException("Resume file must be 5MB or smaller");
        }
        String contentType = file.getContentType();
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase(Locale.ROOT) : "";
        boolean validMime = "application/pdf".equals(contentType) || DOCX_MIME.equals(contentType);
        boolean validExtension = originalName.endsWith(".pdf") || originalName.endsWith(".docx");
        if (!validMime && !validExtension) {
            throw new IllegalArgumentException("Only PDF and DOCX files are supported");
        }
    }

    @Transactional
    public Resume uploadAndParseResume(UUID userId, MultipartFile file) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        validateResumeFile(file);

        try {
            // Parse text using Apache Tika
            log.info("Parsing resume for user: {}", userId);
            String parsedText = tika.parseToString(file.getInputStream());
            
            if (parsedText == null || parsedText.trim().isEmpty()) {
                throw new IllegalArgumentException("Could not extract text from the file");
            }

            // Truncate to reasonable length to avoid blowing up DB or AI token limits (e.g. 20,000 chars)
            if (parsedText.length() > 20000) {
                parsedText = parsedText.substring(0, 20000);
            }

            // Cross-reference against user's connected repositories (detected languages)
            List<Repository> userRepos = repositoryRepository.findByUserIdAndStatusNot(
                    userId, RepositoryStatus.DELETED, PageRequest.of(0, 20)).getContent();
            Set<String> repoLanguages = new LinkedHashSet<>();
            for (Repository r : userRepos) {
                String lang = r.getLanguage();
                if (lang != null && !lang.isBlank()
                        && !"Unknown".equalsIgnoreCase(lang)
                        && !"Not Detected".equalsIgnoreCase(lang)) {
                    repoLanguages.add(lang.trim());
                }
            }

            String githubLanguages = repoLanguages.isEmpty() ? null : String.join(", ", repoLanguages);
            Double verifiedSkillsMatch = null;
            if (!repoLanguages.isEmpty()) {
                String resumeLower = parsedText.toLowerCase(Locale.ROOT);
                long matched = repoLanguages.stream()
                        .filter(lang -> resumeLower.contains(lang.toLowerCase(Locale.ROOT)))
                        .count();
                verifiedSkillsMatch = Math.round(((matched * 100.0) / repoLanguages.size()) * 10.0) / 10.0;
            }

            double atsScore = 0.0;
            String suggestionsJson = "[]";

            try {
                String aiResponse = groqClientService.analyzeResume(parsedText, githubLanguages);
                JsonNode root = objectMapper.readTree(aiResponse);
                if (root.has("atsScore")) {
                    atsScore = root.get("atsScore").asDouble();
                }
                if (root.has("suggestions")) {
                    suggestionsJson = objectMapper.writeValueAsString(root.get("suggestions"));
                }
            } catch (Exception e) {
                log.warn("AI resume evaluation unavailable ({}), computing deterministic ATS heuristic fallback.", e.getMessage());
                atsScore = computeHeuristicAtsScore(parsedText, verifiedSkillsMatch);
                suggestionsJson = objectMapper.writeValueAsString(buildHeuristicSuggestions(parsedText, githubLanguages, verifiedSkillsMatch));
            }

            // Create new resume entry
            Resume resume = Resume.builder()
                    .user(user)
                    .fileName(file.getOriginalFilename())
                    .parsedText(parsedText.trim())
                    .atsScore(atsScore)
                    .verifiedSkillsMatch(verifiedSkillsMatch)
                    .githubLanguages(githubLanguages)
                    .suggestions(suggestionsJson)
                    .build();

            // Delete old resumes for this user so only the newest one exists
            resumeRepository.deleteByUserId(userId);

            gamificationService.awardPoints(user, 20);

            return resumeRepository.save(resume);
            
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse resume file", e);
            throw new RuntimeException("Failed to process resume: " + e.getMessage());
        }
    }

    private double computeHeuristicAtsScore(String text, Double verifiedSkillsMatch) {
        String lower = text.toLowerCase(Locale.ROOT);
        double score = 40.0;
        if (lower.contains("experience") || lower.contains("internship")) score += 12.0;
        if (lower.contains("education") || lower.contains("b.tech") || lower.contains("bachelor") || lower.contains("degree")) score += 10.0;
        if (lower.contains("skills") || lower.contains("technologies")) score += 10.0;
        if (lower.contains("project")) score += 8.0;
        if (lower.contains("github") || lower.contains("linkedin")) score += 6.0;
        if (text.matches("(?s).*\\d+%.*")) score += 8.0;
        if (verifiedSkillsMatch != null && verifiedSkillsMatch >= 50.0) score += 6.0;
        return Math.min(95.0, Math.round(score * 10.0) / 10.0);
    }

    private List<String> buildHeuristicSuggestions(String text, String githubLanguages, Double verifiedSkillsMatch) {
        String lower = text.toLowerCase(Locale.ROOT);
        List<String> list = new ArrayList<>();
        if (!text.matches("(?s).*\\d+%.*")) {
            list.add("Add quantified metrics (e.g., latency reduced by 35%, 99.9% uptime, 10k+ users) to experience bullets.");
        }
        if (!lower.contains("github")) {
            list.add("Include your GitHub profile URL and direct repository links for key engineering projects.");
        }
        if (githubLanguages != null && (verifiedSkillsMatch == null || verifiedSkillsMatch < 100.0)) {
            list.add("Ensure your resume explicitly mentions your verified repository stack (" + githubLanguages + ").");
        }
        if (!lower.contains("skills")) {
            list.add("Add a dedicated Technical Skills section grouped by Languages, Frameworks, and Databases for ATS parsing.");
        }
        if (list.isEmpty()) {
            list.add("Tailor your summary and top 3 skills to mirror the exact keywords from your target job description.");
        }
        return list;
    }
    
    @Transactional(readOnly = true)
    public Resume getLatestResume(UUID userId) {
        return resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .orElseThrow(() -> new ResourceNotFoundException("No resume found for user: " + userId));
    }

    public String tailorResume(UUID userId, MultipartFile file, String jobDescription) {
        if (jobDescription == null || jobDescription.isBlank()) {
            throw new IllegalArgumentException("Job description is required.");
        }
        try {
            String resumeText;

            if (file != null && !file.isEmpty()) {
                validateResumeFile(file);
                resumeText = tika.parseToString(file.getInputStream());
            } else {
                // Use already stored resume
                Resume stored = resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                        .orElseThrow(() -> new ResourceNotFoundException("No resume found. Please upload a resume first."));
                resumeText = stored.getParsedText();
            }

            if (resumeText == null || resumeText.trim().isEmpty()) {
                throw new IllegalArgumentException("Could not extract text from the resume.");
            }

            // Truncate to avoid token overflow
            if (resumeText.length() > 15000) resumeText = resumeText.substring(0, 15000);
            if (jobDescription.length() > 10000) jobDescription = jobDescription.substring(0, 10000);

            return groqClientService.tailorResume(resumeText.trim(), jobDescription.trim());

        } catch (AiRateLimitException | ResourceNotFoundException | IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to tailor resume", e);
            throw new RuntimeException("Failed to tailor resume: " + e.getMessage());
        }
    }
}
