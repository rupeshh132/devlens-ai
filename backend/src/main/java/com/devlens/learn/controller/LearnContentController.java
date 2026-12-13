package com.devlens.learn.controller;

import com.devlens.learn.dto.SyllabusDurationRequest;
import com.devlens.learn.service.LearnContentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/learn/content")
@RequiredArgsConstructor
public class LearnContentController {

    private final LearnContentService learnContentService;
    private final com.devlens.learn.service.LearnPdfService learnPdfService;
    private final com.devlens.learn.service.LearnEntitlementService learnEntitlementService;

    private static org.springframework.http.HttpHeaders privateNoStoreHeaders() {
        org.springframework.http.HttpHeaders h = new org.springframework.http.HttpHeaders();
        h.setCacheControl(org.springframework.http.CacheControl.noStore().cachePrivate());
        return h;
    }

    private static String sanitizeFilenameToken(String raw) {
        if (raw == null || raw.isBlank()) return "notes";
        return raw.replaceAll("[^a-zA-Z0-9_-]", "_");
    }

    @GetMapping("/exams")
    public ResponseEntity<?> getAllExamTypes() {
        return ResponseEntity.ok(learnContentService.getAllExamTypes());
    }

    @GetMapping("/exams/{examTypeId}/subjects")
    public ResponseEntity<?> getSubjects(@PathVariable UUID examTypeId) {
        return ResponseEntity.ok(learnContentService.getSubjectsByExamType(examTypeId));
    }

    @GetMapping("/exams/{examTypeId}/curriculum-index")
    public ResponseEntity<?> getExamCurriculumIndex(@PathVariable UUID examTypeId) {
        return ResponseEntity.ok(learnContentService.getExamCurriculumIndex(examTypeId));
    }

    @GetMapping("/subjects/{subjectId}/chapters")
    public ResponseEntity<?> getChapters(@PathVariable UUID subjectId) {
        return ResponseEntity.ok(learnContentService.getChaptersBySubject(subjectId));
    }

    @GetMapping("/chapters/{chapterId}/topics")
    public ResponseEntity<?> getTopics(
            @PathVariable String chapterId,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        return ResponseEntity.ok(learnContentService.getTopicsByChapter(chapterId, chapterTitle, subjectName, classLevel));
    }

    @PostMapping("/syllabus-durations")
    public ResponseEntity<?> getSyllabusTopicDurations(@RequestBody SyllabusDurationRequest request) {
        return ResponseEntity.ok(learnContentService.getSyllabusTopicDurations(request));
    }

    @GetMapping("/topics/{topicId}/items")
    public ResponseEntity<?> getContentItems(
            org.springframework.security.core.Authentication authentication,
            @PathVariable String topicId,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        var access = learnEntitlementService.resolveAccess(authentication);
        return ResponseEntity.ok()
                .headers(privateNoStoreHeaders())
                .body(learnContentService.getContentItemViewsByTopic(topicId, topicTitle, chapterTitle, subjectName, classLevel, access));
    }

    @GetMapping("/items/{itemId}/access-url")
    public ResponseEntity<?> getItemAccessUrl(
            org.springframework.security.core.Authentication authentication,
            @PathVariable UUID itemId
    ) {
        var access = learnEntitlementService.resolveAccess(authentication);
        return ResponseEntity.ok()
                .headers(privateNoStoreHeaders())
                .body(learnContentService.resolveItemAccessUrl(itemId, access));
    }

    @GetMapping("/topics/{topicId}/questions")
    public ResponseEntity<?> getTopicQuestions(
            org.springframework.security.core.Authentication authentication,
            @PathVariable String topicId,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        var access = learnEntitlementService.resolveAccess(authentication);
        return ResponseEntity.ok()
                .headers(privateNoStoreHeaders())
                .body(learnContentService.getQuestionViewsByTopic(topicId, topicTitle, chapterTitle, subjectName, classLevel, access));
    }

    @PostMapping("/questions/{questionId}/check")
    public ResponseEntity<?> checkTopicQuestionAnswer(
            org.springframework.security.core.Authentication authentication,
            @PathVariable UUID questionId,
            @RequestBody java.util.Map<String, String> body
    ) {
        var access = learnEntitlementService.resolveAccess(authentication);
        return ResponseEntity.ok()
                .headers(privateNoStoreHeaders())
                .body(learnContentService.checkTopicQuestionAnswer(questionId, body != null ? body.get("selectedAnswer") : null, access));
    }

    @GetMapping("/chapters/meta-pdf")
    public ResponseEntity<byte[]> getMetaChapterNotesPdf(
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        byte[] pdfBytes = learnPdfService.generateMetaChapterNotesPdf(topicTitle, chapterTitle, subjectName, classLevel);
        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
        headers.add(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"PrepLens_Chapter_Notes.pdf\"");
        return new ResponseEntity<>(pdfBytes, headers, org.springframework.http.HttpStatus.OK);
    }

    @GetMapping("/chapters/{chapterId}/notes-pdf")
    public ResponseEntity<byte[]> getChapterNotesPdf(
            org.springframework.security.core.Authentication authentication,
            @PathVariable String chapterId,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        var access = learnEntitlementService.resolveAccess(authentication);
        var resolved = learnContentService.resolveChapterEntity(chapterId, chapterTitle, subjectName, classLevel);
        byte[] pdfBytes;
        if (resolved.isPresent()) {
            UUID chId = resolved.get().getId();
            if (access == com.devlens.learn.service.LearnEntitlementService.ViewerAccess.UNENTITLED && !learnContentService.isChapterCompletelyFree(chId)) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).headers(privateNoStoreHeaders()).build();
            }
            pdfBytes = learnPdfService.generateChapterNotesPdf(chId);
        } else {
            pdfBytes = learnPdfService.generateMetaChapterNotesPdf(topicTitle, chapterTitle, subjectName, classLevel);
        }
        org.springframework.http.HttpHeaders headers = privateNoStoreHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
        headers.add(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"PrepLens_Chapter_Notes_" + sanitizeFilenameToken(chapterId) + ".pdf\"");
        return new ResponseEntity<>(pdfBytes, headers, org.springframework.http.HttpStatus.OK);
    }

    @org.springframework.security.access.prepost.PreAuthorize("hasRole('LEARN_USER')")
    @PostMapping("/items/{contentId}/rating")
    public ResponseEntity<?> rateContentItem(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.devlens.learn.security.LearnUserPrincipal principal,
            @PathVariable UUID contentId,
            @RequestBody java.util.Map<String, Object> body
    ) {
        boolean isHelpful = Boolean.TRUE.equals(body.get("isHelpful"));
        String feedbackText = body.get("feedbackText") != null ? body.get("feedbackText").toString() : null;
        learnContentService.rateContentItem(principal.getId(), contentId, isHelpful, feedbackText);
        return ResponseEntity.ok(java.util.Map.of("message", "Rating submitted successfully"));
    }

    @org.springframework.security.access.prepost.PreAuthorize("hasRole('LEARN_USER')")
    @GetMapping("/items/{contentId}/rating")
    public ResponseEntity<?> getContentRating(
            @org.springframework.security.core.annotation.AuthenticationPrincipal com.devlens.learn.security.LearnUserPrincipal principal,
            @PathVariable UUID contentId
    ) {
        return ResponseEntity.ok(learnContentService.getContentRating(principal.getId(), contentId));
    }
}
