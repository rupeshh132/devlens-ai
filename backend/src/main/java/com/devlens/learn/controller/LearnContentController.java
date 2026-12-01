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
            @PathVariable String topicId,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        return ResponseEntity.ok(learnContentService.getContentItemsByTopic(topicId, topicTitle, chapterTitle, subjectName, classLevel));
    }

    @GetMapping("/topics/{topicId}/questions")
    public ResponseEntity<?> getTopicQuestions(
            @PathVariable String topicId,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        return ResponseEntity.ok(learnContentService.getQuestionsByTopic(topicId, topicTitle, chapterTitle, subjectName, classLevel));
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
            @PathVariable String chapterId,
            @RequestParam(required = false) String chapterTitle,
            @RequestParam(required = false) String topicTitle,
            @RequestParam(required = false) String subjectName,
            @RequestParam(required = false) String classLevel
    ) {
        byte[] pdfBytes = learnContentService.resolveChapterEntity(chapterId, chapterTitle, subjectName, classLevel)
                .map(ch -> learnPdfService.generateChapterNotesPdf(ch.getId()))
                .orElseGet(() -> learnPdfService.generateMetaChapterNotesPdf(topicTitle, chapterTitle, subjectName, classLevel));
        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
        headers.add(org.springframework.http.HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"PrepLens_Chapter_Notes_" + chapterId + ".pdf\"");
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
