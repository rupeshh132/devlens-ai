package com.devlens.learn.service;

import com.devlens.api.config.CacheConfig;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.learn.dto.ContentItemView;
import com.devlens.learn.dto.QuestionView;
import com.devlens.learn.dto.SyllabusDurationRequest;
import com.devlens.learn.dto.SyllabusTopicDurationDto;
import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import com.devlens.learn.service.LearnEntitlementService.ViewerAccess;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Slf4j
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
    private final VideoDurationService videoDurationService;
    private final StorageUrlResolver storageUrlResolver;

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "of", "and", "in", "a", "an", "to", "for", "with", "on", "part", "unit", "chapter"
    );

    @Cacheable(cacheNames = CacheConfig.LEARN_EXAMS, unless = "#result == null")
    public List<LearnExamType> getAllExamTypes() {
        return examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_SUBJECTS, key = "#examTypeId", unless = "#result == null")
    public List<LearnSubject> getSubjectsByExamType(UUID examTypeId) {
        return subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examTypeId);
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_CHAPTERS, key = "#subjectId", unless = "#result == null")
    public List<LearnChapter> getChaptersBySubject(UUID subjectId) {
        return chapterRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId);
    }

    /**
     * Returns ordered subject -> chapter IDs and chapter -> topic IDs for an entire exam track
     * in 3 batched queries so Syllabus progress bars track DB topics accurately in real time.
     */
    @Cacheable(cacheNames = CacheConfig.LEARN_EXAM_INDEX, key = "#examTypeId", condition = "#examTypeId != null", unless = "#result == null")
    public Map<String, Object> getExamCurriculumIndex(UUID examTypeId) {
        Map<String, List<String>> subjectChapters = new LinkedHashMap<>();
        Map<String, List<String>> chapterTopics = new LinkedHashMap<>();
        if (examTypeId == null) {
            return Map.of("subjectChapters", subjectChapters, "chapterTopics", chapterTopics);
        }

        List<LearnSubject> subjects = subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examTypeId);
        if (subjects == null || subjects.isEmpty()) {
            return Map.of("subjectChapters", subjectChapters, "chapterTopics", chapterTopics);
        }

        List<UUID> subjectIds = new ArrayList<>();
        for (LearnSubject s : subjects) {
            subjectChapters.put(s.getId().toString(), new ArrayList<>());
            subjectIds.add(s.getId());
        }

        List<LearnChapter> rawChapters = chapterRepository.findBySubjectIdInOrderByOrderIndexAsc(subjectIds);
        if (rawChapters == null || rawChapters.isEmpty()) {
            return Map.of("subjectChapters", subjectChapters, "chapterTopics", chapterTopics);
        }

        List<LearnChapter> chapters = new ArrayList<>(rawChapters);
        chapters.sort(Comparator.comparingInt(c -> c.getOrderIndex() != null ? c.getOrderIndex() : 0));
        List<UUID> chapterIds = new ArrayList<>();
        for (LearnChapter c : chapters) {
            String chId = c.getId().toString();
            chapterTopics.put(chId, new ArrayList<>());
            chapterIds.add(c.getId());
            if (c.getSubjectId() != null) {
                subjectChapters.computeIfAbsent(c.getSubjectId().toString(), k -> new ArrayList<>()).add(chId);
            }
        }

        List<LearnTopic> rawTopics = topicRepository.findByChapterIdInOrderByOrderIndexAsc(chapterIds);
        if (rawTopics != null && !rawTopics.isEmpty()) {
            List<LearnTopic> topics = new ArrayList<>(rawTopics);
            topics.sort(Comparator.comparingInt(t -> t.getOrderIndex() != null ? t.getOrderIndex() : 0));
            for (LearnTopic t : topics) {
                if (t.getChapterId() != null) {
                    chapterTopics
                            .computeIfAbsent(t.getChapterId().toString(), k -> new ArrayList<>())
                            .add(t.getId().toString());
                }
            }
        }

        return Map.of("subjectChapters", subjectChapters, "chapterTopics", chapterTopics);
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_TOPICS, key = "#chapterId", unless = "#result == null")
    public List<LearnTopic> getTopicsByChapter(UUID chapterId) {
        return hydrateTopicDurations(topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId));
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_TOPICS, unless = "#result == null")
    public List<LearnTopic> getTopicsByChapter(String rawChapterId, String chapterTitle, String subjectName, String classLevel) {
        return resolveChapterEntity(rawChapterId, chapterTitle, subjectName, classLevel)
                .map(ch -> hydrateTopicDurations(topicRepository.findByChapterIdOrderByOrderIndexAsc(ch.getId())))
                .orElse(Collections.emptyList());
    }

    private List<LearnTopic> hydrateTopicDurations(List<LearnTopic> topics) {
        if (topics == null || topics.isEmpty()) return Collections.emptyList();
        List<UUID> missingDurationTopicIds = topics.stream()
                .filter(t -> t.getDurationSeconds() == null || t.getDurationSeconds() <= 0)
                .map(LearnTopic::getId)
                .filter(Objects::nonNull)
                .toList();
        if (missingDurationTopicIds.isEmpty()) return topics;

        List<LearnContentItem> batchItems = contentItemRepository.findByTopicIdInOrderByOrderIndexAsc(missingDurationTopicIds);
        if (batchItems == null || batchItems.isEmpty()) return topics;

        if (videoDurationService != null) {
            videoDurationService.syncMissingVideoDurations(batchItems, 8);
        }
        Map<UUID, Integer> sumByTopic = new HashMap<>();
        for (LearnContentItem item : batchItems) {
            if (!"VIDEO".equalsIgnoreCase(item.getType()) || item.getTopicId() == null) continue;
            Integer secs = item.getDurationSeconds();
            if ((secs == null || secs <= 0) && videoDurationService != null) {
                secs = videoDurationService.extractUrlSegmentDurationSeconds(item.getContentUrl());
            }
            if (secs != null && secs > 0) {
                sumByTopic.merge(item.getTopicId(), secs, Integer::sum);
            }
        }
        for (LearnTopic t : topics) {
            if (t.getDurationSeconds() == null || t.getDurationSeconds() <= 0) {
                Integer computed = sumByTopic.get(t.getId());
                if (computed != null && computed > 0) {
                    t.setDurationSeconds(computed);
                }
            }
        }
        return topics;
    }

    /**
     * Resolves real exact durations (VIDEO -> LESSON -> NOTES_READ -> NONE) for a batch of syllabus
     * chapters & topics (both DB UUIDs and static curriculum IDs) in minimal queries.
     */
    public Map<String, SyllabusTopicDurationDto> getSyllabusTopicDurations(SyllabusDurationRequest request) {
        Map<String, SyllabusTopicDurationDto> result = new LinkedHashMap<>();
        if (request == null || request.getChapters() == null || request.getChapters().isEmpty()) {
            return result;
        }

        List<LearnSubject> candidateSubjects = findCandidateSubjects(request.getClassLevel(), request.getSubjectName());
        Map<UUID, LearnChapter> chapterMap = new LinkedHashMap<>();
        for (LearnSubject sub : candidateSubjects) {
            for (LearnChapter ch : chapterRepository.findBySubjectIdOrderByOrderIndexAsc(sub.getId())) {
                chapterMap.put(ch.getId(), ch);
            }
        }
        for (SyllabusDurationRequest.ChapterQuery cq : request.getChapters()) {
            UUID chUuid = parseUuidOrNull(cq.getChapterId());
            if (chUuid != null && !chapterMap.containsKey(chUuid)) {
                chapterRepository.findById(chUuid).ifPresent(ch -> chapterMap.put(ch.getId(), ch));
            }
        }

        Map<UUID, List<LearnTopic>> topicsByChapter = new LinkedHashMap<>();
        Map<UUID, LearnTopic> topicsById = new LinkedHashMap<>();
        for (UUID chId : chapterMap.keySet()) {
            List<LearnTopic> chTopics = topicRepository.findByChapterIdOrderByOrderIndexAsc(chId);
            topicsByChapter.put(chId, chTopics);
            for (LearnTopic t : chTopics) {
                topicsById.put(t.getId(), t);
            }
        }
        for (SyllabusDurationRequest.ChapterQuery cq : request.getChapters()) {
            if (cq.getTopics() == null) continue;
            for (SyllabusDurationRequest.TopicQuery tq : cq.getTopics()) {
                UUID tUuid = parseUuidOrNull(tq.getTopicId());
                if (tUuid != null && !topicsById.containsKey(tUuid)) {
                    topicRepository.findById(tUuid).ifPresent(t -> topicsById.put(t.getId(), t));
                }
            }
        }

        Map<UUID, List<LearnContentItem>> itemsByTopic = new HashMap<>();
        if (!topicsById.isEmpty()) {
            List<LearnContentItem> allItems = contentItemRepository.findByTopicIdInOrderByOrderIndexAsc(topicsById.keySet());
            if (allItems != null) {
                if (videoDurationService != null) {
                    videoDurationService.syncMissingVideoDurations(allItems, 12);
                }
                for (LearnContentItem item : allItems) {
                    if (item.getTopicId() != null) {
                        itemsByTopic.computeIfAbsent(item.getTopicId(), k -> new ArrayList<>()).add(item);
                    }
                }
            }
        }

        List<LearnChapter> allCandidateChapters = new ArrayList<>(chapterMap.values());
        for (SyllabusDurationRequest.ChapterQuery cq : request.getChapters()) {
            if (cq.getTopics() == null) continue;
            List<LearnChapter> orderedChapters = orderChaptersForQuery(allCandidateChapters, cq);

            for (SyllabusDurationRequest.TopicQuery tq : cq.getTopics()) {
                if (tq.getTopicId() == null) continue;
                LearnTopic matched = resolveTopicForDurationQuery(tq, cq, orderedChapters, topicsByChapter, topicsById);
                result.put(tq.getTopicId(), computeTopicDurationDto(tq.getTopicId(), matched, itemsByTopic));
            }
        }

        return result;
    }

    private UUID parseUuidOrNull(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    private List<LearnChapter> orderChaptersForQuery(List<LearnChapter> candidates, SyllabusDurationRequest.ChapterQuery cq) {
        UUID chUuid = parseUuidOrNull(cq.getChapterId());
        if (chUuid != null) {
            for (LearnChapter ch : candidates) {
                if (ch.getId().equals(chUuid)) {
                    return List.of(ch);
                }
            }
        }
        Set<String> chTokens = tokenize(cq.getChapterTitle());
        if (chTokens.isEmpty() || candidates.isEmpty()) return candidates;
        List<LearnChapter> sorted = new ArrayList<>(candidates);
        sorted.sort((a, b) -> Integer.compare(
                scoreOverlap(chTokens, tokenize(b.getTitle()), cq.getChapterTitle(), b.getTitle()),
                scoreOverlap(chTokens, tokenize(a.getTitle()), cq.getChapterTitle(), a.getTitle())
        ));
        return sorted.subList(0, Math.min(3, sorted.size()));
    }

    private LearnTopic resolveTopicForDurationQuery(
            SyllabusDurationRequest.TopicQuery tq,
            SyllabusDurationRequest.ChapterQuery cq,
            List<LearnChapter> topChapters,
            Map<UUID, List<LearnTopic>> topicsByChapter,
            Map<UUID, LearnTopic> topicsById
    ) {
        UUID tUuid = parseUuidOrNull(tq.getTopicId());
        if (tUuid != null && topicsById.containsKey(tUuid)) {
            return topicsById.get(tUuid);
        }
        Set<String> chTokens = tokenize(cq.getChapterTitle());
        Set<String> topicTokens = tokenize(tq.getTopicTitle());
        LearnTopic bestTopic = null;
        int bestScore = -1;
        for (LearnChapter ch : topChapters) {
            int chBonus = scoreOverlap(chTokens, tokenize(ch.getTitle()), cq.getChapterTitle(), ch.getTitle()) * 2;
            for (LearnTopic t : topicsByChapter.getOrDefault(ch.getId(), Collections.emptyList())) {
                int tScore = scoreOverlap(topicTokens, tokenize(t.getTitle()), tq.getTopicTitle(), t.getTitle()) * 3 + chBonus;
                if (tScore > bestScore) {
                    bestScore = tScore;
                    bestTopic = t;
                }
            }
        }
        return bestScore >= 2 ? bestTopic : null;
    }

    private SyllabusTopicDurationDto computeTopicDurationDto(
            String requestedTopicId,
            LearnTopic topic,
            Map<UUID, List<LearnContentItem>> itemsByTopic
    ) {
        if (topic == null) {
            return new SyllabusTopicDurationDto(requestedTopicId, null, "NONE");
        }
        List<LearnContentItem> directItems = itemsByTopic.getOrDefault(topic.getId(), Collections.emptyList());

        int videoSeconds = 0;
        int notesSeconds = 0;
        for (LearnContentItem item : directItems) {
            Integer secs = item.getDurationSeconds();
            if ("VIDEO".equalsIgnoreCase(item.getType())) {
                if ((secs == null || secs <= 0) && videoDurationService != null) {
                    secs = videoDurationService.extractUrlSegmentDurationSeconds(item.getContentUrl());
                }
                if (secs != null && secs > 0) {
                    videoSeconds += secs;
                }
            } else if (("NOTES_PDF".equalsIgnoreCase(item.getType()) || "PDF".equalsIgnoreCase(item.getType()) || "ARTICLE".equalsIgnoreCase(item.getType()))
                    && secs != null && secs > 0) {
                notesSeconds += secs;
            }
        }

        if (videoSeconds > 0) {
            return new SyllabusTopicDurationDto(requestedTopicId, videoSeconds, "VIDEO");
        }
        if (topic.getDurationSeconds() != null && topic.getDurationSeconds() > 0) {
            return new SyllabusTopicDurationDto(requestedTopicId, topic.getDurationSeconds(), "LESSON");
        }
        if (notesSeconds > 0) {
            return new SyllabusTopicDurationDto(requestedTopicId, notesSeconds, "NOTES_READ");
        }
        if (topic.getDescription() != null && !topic.getDescription().isBlank()) {
            int words = topic.getDescription().trim().split("\\s+").length;
            if (words >= 25) {
                int readMins = Math.max(1, (int) Math.ceil(words / 180.0));
                return new SyllabusTopicDurationDto(requestedTopicId, readMins * 60, "NOTES_READ");
            }
        }
        return new SyllabusTopicDurationDto(requestedTopicId, null, "NONE");
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_CONTENT_ITEMS, key = "#topicId", condition = "#topicId != null", unless = "#result == null")
    public List<LearnContentItem> getContentItemsByTopic(UUID topicId) {
        return getContentItemsByTopic(topicId != null ? topicId.toString() : null, null, null, null, null);
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_CONTENT_ITEMS, unless = "#result == null")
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

    @Cacheable(cacheNames = CacheConfig.LEARN_TOPIC_QUESTIONS, key = "#topicId", condition = "#topicId != null", unless = "#result == null")
    public List<LearnQuestion> getQuestionsByTopic(UUID topicId) {
        return getQuestionsByTopic(topicId != null ? topicId.toString() : null, null, null, null, null);
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_TOPIC_QUESTIONS, unless = "#result == null")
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

    public List<ContentItemView> getContentItemViewsByTopic(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel,
            ViewerAccess access
    ) {
        List<LearnContentItem> items = getContentItemsByTopic(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        List<ContentItemView> views = new ArrayList<>(items.size());
        for (LearnContentItem item : items) {
            views.add(toContentItemView(item, access));
        }
        return views;
    }

    private ContentItemView toContentItemView(LearnContentItem item, ViewerAccess access) {
        String rawUrl = item.getContentUrl();
        boolean isVideo = "VIDEO".equalsIgnoreCase(item.getType());
        int ttl = isVideo ? StorageUrlResolver.VIDEO_TTL_SECONDS : StorageUrlResolver.PDF_TTL_SECONDS;

        if (access == ViewerAccess.ADMIN) {
            String previewUrl = null;
            if (storageUrlResolver.isStorageUri(rawUrl)) {
                try {
                    previewUrl = storageUrlResolver.resolveForViewer(rawUrl, ttl);
                } catch (Exception e) {
                    log.warn("Admin preview signed URL failed for item {}: {}", item.getId(), e.getMessage());
                }
            } else {
                previewUrl = rawUrl;
            }
            return new ContentItemView(
                    item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                    rawUrl, previewUrl, item.isFree(), item.getOrderIndex(),
                    item.getDurationSeconds(), item.getCreatedAt(), false, false
            );
        }

        if (!item.isFree() && access == ViewerAccess.UNENTITLED) {
            return new ContentItemView(
                    item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                    null, null, item.isFree(), item.getOrderIndex(),
                    item.getDurationSeconds(), item.getCreatedAt(), true, false
            );
        }

        if (storageUrlResolver.isStorageUri(rawUrl)) {
            if (isVideo) {
                return new ContentItemView(
                        item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                        null, null, item.isFree(), item.getOrderIndex(),
                        item.getDurationSeconds(), item.getCreatedAt(), false, true
                );
            }
            try {
                String signed = storageUrlResolver.resolveForViewer(rawUrl, ttl);
                return new ContentItemView(
                        item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                        signed, null, item.isFree(), item.getOrderIndex(),
                        item.getDurationSeconds(), item.getCreatedAt(), false, false
                );
            } catch (Exception e) {
                log.warn("Signed URL resolution failed for item {}: {}", item.getId(), e.getMessage());
                return new ContentItemView(
                        item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                        null, null, item.isFree(), item.getOrderIndex(),
                        item.getDurationSeconds(), item.getCreatedAt(), true, false
                );
            }
        }

        return new ContentItemView(
                item.getId(), item.getTopicId(), item.getType(), item.getTitle(),
                rawUrl, null, item.isFree(), item.getOrderIndex(),
                item.getDurationSeconds(), item.getCreatedAt(), false, false
        );
    }

    public Map<String, Object> resolveItemAccessUrl(UUID itemId, ViewerAccess access) {
        LearnContentItem item = contentItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Content item not found: " + itemId));
        if (access == ViewerAccess.UNENTITLED && !item.isFree()) {
            throw new AccessDeniedException("Pro subscription required to access this content");
        }
        boolean isVideo = "VIDEO".equalsIgnoreCase(item.getType());
        int ttl = isVideo ? StorageUrlResolver.VIDEO_TTL_SECONDS : StorageUrlResolver.PDF_TTL_SECONDS;
        String resolved = storageUrlResolver.resolveForViewer(item.getContentUrl(), ttl);
        return Map.of("url", resolved != null ? resolved : "");
    }

    public boolean isTopicCompletelyFree(UUID topicId) {
        if (topicId == null) return false;
        List<LearnContentItem> items = contentItemRepository.findByTopicIdOrderByOrderIndexAsc(topicId);
        return !items.isEmpty() && items.stream().allMatch(LearnContentItem::isFree);
    }

    public List<QuestionView> getQuestionViewsByTopic(
            String rawTopicId,
            String topicTitle,
            String chapterTitle,
            String subjectName,
            String classLevel,
            ViewerAccess access
    ) {
        List<LearnQuestion> questions = getQuestionsByTopic(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        if (questions.isEmpty()) {
            return Collections.emptyList();
        }
        Optional<LearnTopic> resolvedOpt = resolveTopicEntity(rawTopicId, topicTitle, chapterTitle, subjectName, classLevel);
        boolean topicFree = resolvedOpt.map(t -> isTopicCompletelyFree(t.getId())).orElse(false);
        boolean locked = (access == ViewerAccess.UNENTITLED && !topicFree);

        List<QuestionView> views = new ArrayList<>(questions.size());
        for (LearnQuestion q : questions) {
            if (locked) {
                views.add(new QuestionView(
                        q.getId(), q.getTopicId(), null, null, null,
                        q.getQuestionType(), q.getSubject(), q.getChapter(),
                        q.getMarks(), q.getNegativeMarks(), null, null, null,
                        q.getSyllabusTag(), null, null, null, q.getParentCaseId(),
                        null, q.getDifficulty(), q.getSourceYear(), q.isVerified(), q.getCreatedAt(), true
                ));
            } else {
                views.add(new QuestionView(
                        q.getId(), q.getTopicId(), q.getQuestionText(), q.getOptionsJson(), q.getCorrectAnswer(),
                        q.getQuestionType(), q.getSubject(), q.getChapter(),
                        q.getMarks(), q.getNegativeMarks(), q.getPartialMarkingRule(), q.getToleranceMin(), q.getToleranceMax(),
                        q.getSyllabusTag(), q.getModelAnswer(), q.getMarkingSchemeJson(), q.getCasePassage(), q.getParentCaseId(),
                        q.getExplanation(), q.getDifficulty(), q.getSourceYear(), q.isVerified(), q.getCreatedAt(), false
                ));
            }
        }
        return views;
    }

    public Map<String, Object> checkTopicQuestionAnswer(UUID questionId, String selectedAnswer, ViewerAccess access) {
        LearnQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found: " + questionId));
        if (access == ViewerAccess.UNENTITLED && !isTopicCompletelyFree(q.getTopicId())) {
            throw new AccessDeniedException("Pro subscription required to check this question");
        }
        String expected = q.getCorrectAnswer() != null ? q.getCorrectAnswer().trim() : "";
        String submitted = selectedAnswer != null ? selectedAnswer.trim() : "";
        boolean isCorrect = !expected.isEmpty() && expected.equalsIgnoreCase(submitted);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("correct", isCorrect);
        res.put("correctAnswer", q.getCorrectAnswer());
        res.put("explanation", q.getExplanation());
        return res;
    }

    public boolean isChapterCompletelyFree(UUID chapterId) {
        if (chapterId == null) return false;
        List<LearnTopic> topics = topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId);
        if (topics.isEmpty()) return false;
        List<UUID> topicIds = topics.stream().map(LearnTopic::getId).toList();
        List<LearnContentItem> items = contentItemRepository.findByTopicIdInOrderByOrderIndexAsc(topicIds);
        return !items.isEmpty() && items.stream().allMatch(LearnContentItem::isFree);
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
