package com.devlens.learn.service;

import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@RequiredArgsConstructor
public class LearnContentService {

    private final LearnExamTypeRepository examTypeRepository;
    private final LearnSubjectRepository subjectRepository;
    private final LearnChapterRepository chapterRepository;
    private final LearnTopicRepository topicRepository;
    private final LearnContentItemRepository contentItemRepository;
    private final LearnQuestionRepository questionRepository;
    private final LearnContentRatingRepository contentRatingRepository;

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "of", "and", "in", "a", "an", "to", "for", "with", "on", "part", "unit", "chapter"
    );

    public List<LearnExamType> getAllExamTypes() {
        return examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
    }

    public List<LearnSubject> getSubjectsByExamType(UUID examTypeId) {
        return subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examTypeId);
    }

    public List<LearnChapter> getChaptersBySubject(UUID subjectId) {
        return chapterRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId);
    }

    public List<LearnTopic> getTopicsByChapter(UUID chapterId) {
        return topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId);
    }

    public List<LearnTopic> getTopicsByChapter(String rawChapterId, String chapterTitle, String subjectName, String classLevel) {
        return resolveChapterEntity(rawChapterId, chapterTitle, subjectName, classLevel)
                .map(ch -> topicRepository.findByChapterIdOrderByOrderIndexAsc(ch.getId()))
                .orElse(Collections.emptyList());
    }

    public List<LearnContentItem> getContentItemsByTopic(UUID topicId) {
        return getContentItemsByTopic(topicId != null ? topicId.toString() : null, null, null, null, null);
    }

    public List<LearnContentItem> getContentItemsByTopic(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel
    ) {
        Optional<LearnTopic> resolvedOpt = resolveTopicEntity(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        if (resolvedOpt.isEmpty()) {
            return buildMetaFallbackItems(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        }

        LearnTopic resolvedTopic = resolvedOpt.get();
        UUID topicUuid = resolvedTopic.getId();
        List<LearnContentItem> items = new ArrayList<>(contentItemRepository.findByTopicIdOrderByOrderIndexAsc(topicUuid));

        boolean hasVideo = items.stream().anyMatch(i -> "VIDEO".equalsIgnoreCase(i.getType()));
        boolean hasPdf = items.stream().anyMatch(i -> "NOTES_PDF".equalsIgnoreCase(i.getType()) || "PDF".equalsIgnoreCase(i.getType()));

        UUID chapterId = resolvedTopic.getChapterId();
        if (chapterId != null && (!hasVideo || !hasPdf)) {
            List<LearnTopic> chapterTopics = topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId);
            Set<String> seenVideoUrls = new HashSet<>();
            items.stream()
                    .filter(i -> "VIDEO".equalsIgnoreCase(i.getType()) && i.getContentUrl() != null)
                    .forEach(i -> seenVideoUrls.add(i.getContentUrl().trim()));

            int inheritedVideos = 0;
            for (LearnTopic ct : chapterTopics) {
                if (ct.getId().equals(topicUuid)) continue;
                List<LearnContentItem> otherItems = contentItemRepository.findByTopicIdOrderByOrderIndexAsc(ct.getId());
                for (LearnContentItem other : otherItems) {
                    if (!hasVideo && "VIDEO".equalsIgnoreCase(other.getType()) && inheritedVideos < 2) {
                        String urlKey = other.getContentUrl() != null ? other.getContentUrl().trim() : "";
                        if (!urlKey.isEmpty() && seenVideoUrls.add(urlKey)) {
                            items.add(other);
                            inheritedVideos++;
                        }
                    } else if (!hasPdf && ("NOTES_PDF".equalsIgnoreCase(other.getType()) || "PDF".equalsIgnoreCase(other.getType()))) {
                        items.add(other);
                        hasPdf = true;
                    }
                }
                if (inheritedVideos > 0) hasVideo = true;
                if (hasVideo && hasPdf) break;
            }

            if (!hasPdf) {
                chapterRepository.findById(chapterId).ifPresent(ch -> {
                    LearnContentItem pdfItem = new LearnContentItem();
                    pdfItem.setId(ch.getId());
                    pdfItem.setTopicId(topicUuid);
                    pdfItem.setType("NOTES_PDF");
                    pdfItem.setTitle("Master Chapter Notes (PDF): " + ch.getTitle());
                    pdfItem.setContentUrl("/api/v1/learn/content/chapters/" + ch.getId() + "/notes-pdf");
                    pdfItem.setFree(true);
                    pdfItem.setOrderIndex(99);
                    items.add(pdfItem);
                });
            }
        }
        return items;
    }

    public List<LearnQuestion> getQuestionsByTopic(UUID topicId) {
        return getQuestionsByTopic(topicId != null ? topicId.toString() : null, null, null, null, null);
    }

    public List<LearnQuestion> getQuestionsByTopic(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel
    ) {
        Optional<LearnTopic> resolvedOpt = resolveTopicEntity(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        if (resolvedOpt.isEmpty()) {
            return Collections.emptyList();
        }
        LearnTopic topic = resolvedOpt.get();
        List<LearnQuestion> direct = new ArrayList<>(questionRepository.findByTopicId(topic.getId()));
        if (!direct.isEmpty() || topic.getChapterId() == null) {
            return direct;
        }
        List<LearnQuestion> chapterFallback = new ArrayList<>();
        for (LearnTopic ct : topicRepository.findByChapterIdOrderByOrderIndexAsc(topic.getChapterId())) {
            if (!ct.getId().equals(topic.getId())) {
                chapterFallback.addAll(questionRepository.findByTopicId(ct.getId()));
                if (chapterFallback.size() >= 10) break;
            }
        }
        return chapterFallback.size() > 10 ? chapterFallback.subList(0, 10) : chapterFallback;
    }

    public Optional<LearnChapter> resolveChapterEntity(
            String rawChapterId,
            String chapterTitle,
            String subjectName,
            String classLevel
    ) {
        if (rawChapterId != null && !rawChapterId.isBlank()) {
            try {
                UUID uuid = UUID.fromString(rawChapterId.trim());
                Optional<LearnChapter> found = chapterRepository.findById(uuid);
                if (found.isPresent()) return found;
            } catch (IllegalArgumentException ignored) {}
        }

        String effClass = inferClassLevel(rawChapterId, classLevel);
        List<LearnSubject> candidateSubjects = findCandidateSubjects(effClass, subjectName);
        if (candidateSubjects.isEmpty() || chapterTitle == null || chapterTitle.isBlank()) {
            return Optional.empty();
        }

        Set<String> targetTokens = tokenize(chapterTitle);
        LearnChapter best = null;
        int bestScore = 0;
        for (LearnSubject sub : candidateSubjects) {
            for (LearnChapter ch : chapterRepository.findBySubjectIdOrderByOrderIndexAsc(sub.getId())) {
                int score = scoreOverlap(targetTokens, tokenize(ch.getTitle()), chapterTitle, ch.getTitle());
                if (score > bestScore) {
                    bestScore = score;
                    best = ch;
                }
            }
        }
        return bestScore >= 1 ? Optional.ofNullable(best) : Optional.empty();
    }

    private Optional<LearnTopic> resolveTopicEntity(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel
    ) {
        if (rawTopicId != null && !rawTopicId.isBlank()) {
            try {
                UUID uuid = UUID.fromString(rawTopicId.trim());
                Optional<LearnTopic> direct = topicRepository.findById(uuid);
                if (direct.isPresent()) return direct;
            } catch (IllegalArgumentException ignored) {}
        }

        String effClass = inferClassLevel(rawTopicId, classLevel);
        List<LearnSubject> candidateSubjects = findCandidateSubjects(effClass, subjectName);
        if (candidateSubjects.isEmpty()) {
            return Optional.empty();
        }

        List<LearnChapter> candidateChapters = new ArrayList<>();
        for (LearnSubject sub : candidateSubjects) {
            candidateChapters.addAll(chapterRepository.findBySubjectIdOrderByOrderIndexAsc(sub.getId()));
        }
        if (candidateChapters.isEmpty()) return Optional.empty();

        Set<String> chTokens = tokenize(chapterTitle);
        if (!chTokens.isEmpty()) {
            candidateChapters.sort((a, b) -> Integer.compare(
                    scoreOverlap(chTokens, tokenize(b.getTitle()), chapterTitle, b.getTitle()),
                    scoreOverlap(chTokens, tokenize(a.getTitle()), chapterTitle, a.getTitle())
            ));
        }

        List<LearnChapter> topChapters = candidateChapters.subList(0, Math.min(3, candidateChapters.size()));
        Set<String> topicTokens = tokenize(topicTitle);
        LearnTopic bestTopic = null;
        int bestScore = -1;
        for (LearnChapter ch : topChapters) {
            int chBonus = scoreOverlap(chTokens, tokenize(ch.getTitle()), chapterTitle, ch.getTitle()) * 2;
            for (LearnTopic t : topicRepository.findByChapterIdOrderByOrderIndexAsc(ch.getId())) {
                int tScore = scoreOverlap(topicTokens, tokenize(t.getTitle()), topicTitle, t.getTitle()) * 3 + chBonus;
                if (tScore > bestScore) {
                    bestScore = tScore;
                    bestTopic = t;
                }
            }
        }
        return bestScore >= 2 ? Optional.ofNullable(bestTopic) : Optional.empty();
    }

    private List<LearnContentItem> buildMetaFallbackItems(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel
    ) {
        String effectiveTitle = (chapterTitle != null && !chapterTitle.isBlank())
                ? chapterTitle
                : (topicTitle != null && !topicTitle.isBlank() ? topicTitle : null);
        if (effectiveTitle == null) return Collections.emptyList();

        StringBuilder qs = new StringBuilder("/api/v1/learn/content/chapters/meta-pdf?");
        qs.append("chapterTitle=").append(enc(effectiveTitle));
        if (topicTitle != null && !topicTitle.isBlank()) qs.append("&topicTitle=").append(enc(topicTitle));
        if (subjectName != null && !subjectName.isBlank()) qs.append("&subjectName=").append(enc(subjectName));
        if (classLevel != null && !classLevel.isBlank()) qs.append("&classLevel=").append(enc(classLevel));

        LearnContentItem pdf = new LearnContentItem();
        String seed = (rawTopicId != null ? rawTopicId : "") + "|" + effectiveTitle;
        pdf.setId(UUID.nameUUIDFromBytes(seed.getBytes(StandardCharsets.UTF_8)));
        pdf.setType("NOTES_PDF");
        pdf.setTitle("Master Chapter Notes (PDF): " + effectiveTitle);
        pdf.setContentUrl(qs.toString());
        pdf.setFree(true);
        pdf.setOrderIndex(99);
        return List.of(pdf);
    }

    private String enc(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8);
    }

    private String inferClassLevel(String rawId, String classLevel) {
        if (classLevel != null && !classLevel.isBlank()) return classLevel.trim();
        if (rawId == null) return "";
        String s = rawId.toLowerCase();
        if (s.startsWith("c9-")) return "Class 9";
        if (s.startsWith("c10-")) return "Class 10";
        if (s.startsWith("c11-")) return "Class 11";
        if (s.startsWith("c12-")) return "Class 12";
        if (s.startsWith("jm-")) return "JEE Mains";
        if (s.startsWith("ja-")) return "JEE Advanced";
        if (s.startsWith("nu-")) return "NEET UG";
        return "";
    }

    private List<LearnSubject> findCandidateSubjects(String classLevel, String subjectName) {
        List<LearnExamType> allExams = examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
        String gLower = (classLevel != null ? classLevel : "").toLowerCase();
        List<LearnExamType> matchingExams = new ArrayList<>();
        for (LearnExamType e : allExams) {
            String eName = (e.getName() != null ? e.getName() : "").toLowerCase();
            String eSlug = (e.getSlug() != null ? e.getSlug() : "").toLowerCase();
            if (gLower.isBlank()) {
                matchingExams.add(e);
            } else if (gLower.contains("neet") && (eName.contains("neet") || eSlug.contains("neet"))) {
                matchingExams.add(e);
            } else if (gLower.contains("jee") && (gLower.contains("adv") || gLower.contains("iit"))
                    && (eName.contains("adv") || eSlug.contains("adv"))) {
                matchingExams.add(e);
            } else if (gLower.contains("jee") && !gLower.contains("adv") && (eName.contains("jee") && !eName.contains("adv"))) {
                matchingExams.add(e);
            } else {
                String gDigits = gLower.replaceAll("[^0-9]", "");
                String eDigits = eName.replaceAll("[^0-9]", "");
                if (!gDigits.isEmpty() && gDigits.equals(eDigits)) {
                    matchingExams.add(e);
                } else if (!gLower.isBlank() && (eName.contains(gLower) || gLower.contains(eName))) {
                    matchingExams.add(e);
                }
            }
        }
        if (matchingExams.isEmpty()) matchingExams = allExams;

        List<LearnSubject> allForTrack = new ArrayList<>();
        for (LearnExamType ex : matchingExams) {
            allForTrack.addAll(subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(ex.getId()));
        }
        if (allForTrack.isEmpty() || subjectName == null || subjectName.isBlank()) {
            return allForTrack;
        }
        String sLower = subjectName.toLowerCase();
        List<LearnSubject> filtered = new ArrayList<>();
        for (LearnSubject sub : allForTrack) {
            String sn = (sub.getName() != null ? sub.getName() : "").toLowerCase();
            if (sn.contains(sLower) || sLower.contains(sn)
                    || (sLower.contains("math") && sn.contains("math"))
                    || ((sLower.contains("bot") || sLower.contains("zoo")) && sn.contains("bio"))
                    || ((sLower.contains("sst") || sLower.contains("social")) && sn.contains("social"))) {
                filtered.add(sub);
            }
        }
        return !filtered.isEmpty() ? filtered : allForTrack;
    }

    private Set<String> tokenize(String raw) {
        Set<String> tokens = new HashSet<>();
        if (raw == null || raw.isBlank()) return tokens;
        for (String part : raw.toLowerCase().replaceAll("[^a-z0-9 ]", " ").split("\\s+")) {
            if (part.length() >= 3 && !STOP_WORDS.contains(part)) {
                tokens.add(part);
            }
        }
        return tokens;
    }

    private int scoreOverlap(Set<String> a, Set<String> b, String rawA, String rawB) {
        if (a.isEmpty() || b.isEmpty()) return 0;
        int overlap = 0;
        for (String t : a) {
            if (b.contains(t)) overlap++;
        }
        String cleanA = rawA != null ? rawA.toLowerCase().replaceAll("[^a-z0-9]", "") : "";
        String cleanB = rawB != null ? rawB.toLowerCase().replaceAll("[^a-z0-9]", "") : "";
        if (!cleanA.isEmpty() && !cleanB.isEmpty() && (cleanA.contains(cleanB) || cleanB.contains(cleanA))) {
            overlap += 2;
        }
        return overlap;
    }

    public void rateContentItem(UUID userId, UUID contentId, boolean isHelpful, String feedbackText) {
        LearnContentRating rating = contentRatingRepository.findByUserIdAndContentId(userId, contentId)
                .orElseGet(() -> {
                    LearnContentRating r = new LearnContentRating();
                    r.setUserId(userId);
                    r.setContentId(contentId);
                    return r;
                });
        rating.setHelpful(isHelpful);
        rating.setFeedbackText(feedbackText);
        contentRatingRepository.save(rating);
    }

    public java.util.Map<String, Object> getContentRating(UUID userId, UUID contentId) {
        java.util.Optional<LearnContentRating> userRating = contentRatingRepository.findByUserIdAndContentId(userId, contentId);
        long helpfulCount = contentRatingRepository.countByContentIdAndIsHelpfulTrue(contentId);
        long doubtCount = contentRatingRepository.countByContentIdAndIsHelpfulFalse(contentId);

        java.util.Map<String, Object> res = new java.util.HashMap<>();
        res.put("rated", userRating.isPresent());
        res.put("userRating", userRating.map(LearnContentRating::isHelpful).orElse(null));
        res.put("feedbackText", userRating.map(LearnContentRating::getFeedbackText).orElse(null));
        res.put("helpfulCount", helpfulCount);
        res.put("doubtCount", doubtCount);
        return res;
    }
}
