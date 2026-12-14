package com.devlens.learn.service;

import com.devlens.api.config.CacheConfig;
import com.devlens.api.config.EvictLearnPyqCache;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.service.storage.StorageService;
import com.devlens.learn.dto.CreatePyqPaperRequest;
import com.devlens.learn.dto.PyqPaperView;
import com.devlens.learn.dto.PyqQuestionView;
import com.devlens.learn.entity.LearnContentItem;
import com.devlens.learn.entity.LearnPyqPaper;
import com.devlens.learn.entity.LearnPyqQuestion;
import com.devlens.learn.repository.LearnContentItemRepository;
import com.devlens.learn.repository.LearnPyqPaperRepository;
import com.devlens.learn.repository.LearnPyqQuestionRepository;
import com.devlens.learn.service.LearnEntitlementService.ViewerAccess;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.event.EventListener;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class LearnPyqService {

    private final LearnPyqPaperRepository paperRepository;
    private final LearnPyqQuestionRepository questionRepository;
    private final LearnContentItemRepository contentItemRepository;
    private final StorageService storageService;
    private final ObjectMapper objectMapper;
    private final PdfWatermarkSanitizerService pdfWatermarkSanitizerService;
    private final StorageUrlResolver storageUrlResolver;

    @Value("${app.startup.pdf-sanitize-sweep-enabled:false}")
    private boolean startupPdfSanitizeSweepEnabled;

    @Cacheable(cacheNames = CacheConfig.LEARN_PYQ_LIST, unless = "#result == null")
    @Transactional(readOnly = true)
    public List<LearnPyqPaper> getPapers(String targetClass, String subject, Integer year) {
        if (targetClass != null && !targetClass.trim().isEmpty() && !targetClass.equalsIgnoreCase("ALL")) {
            if (subject != null && !subject.trim().isEmpty() && !subject.equalsIgnoreCase("ALL")) {
                if (year != null && year > 0) {
                    return paperRepository.findByTargetClassAndSubjectAndYearOrderByCreatedAtDesc(targetClass.trim(), subject.trim(), year);
                }
                return paperRepository.findByTargetClassAndSubjectOrderByYearDescCreatedAtDesc(targetClass.trim(), subject.trim());
            }
            if (year != null && year > 0) {
                return paperRepository.findByTargetClassAndYearOrderByCreatedAtDesc(targetClass.trim(), year);
            }
            return paperRepository.findByTargetClassOrderByYearDescCreatedAtDesc(targetClass.trim());
        }
        return paperRepository.findAllByOrderByYearDescCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public LearnPyqPaper getPaperById(UUID id) {
        return paperRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found with ID: " + id));
    }

    @Cacheable(cacheNames = CacheConfig.LEARN_PYQ_DETAIL, key = "#id", unless = "#result == null")
    @Transactional(readOnly = true)
    public Map<String, Object> getPaperWithQuestions(UUID id) {
        LearnPyqPaper paper = getPaperById(id);
        List<LearnPyqQuestion> questions = questionRepository.findByPaperIdOrderByQuestionNumberAsc(id);
        return Map.of(
                "paper", paper,
                "questions", questions
        );
    }

    @Transactional(readOnly = true)
    public List<PyqPaperView> getPaperViews(String targetClass, String subject, Integer year, ViewerAccess access) {
        return getPaperViews(targetClass, subject, year, null, access);
    }

    /**
     * Returns PYQ paper views filtered by optional metadata-only search (title, subject, targetClass, paperCode, year).
     */
    @Transactional(readOnly = true)
    public List<PyqPaperView> getPaperViews(String targetClass, String subject, Integer year, String search, ViewerAccess access) {
        List<LearnPyqPaper> papers = getPapers(targetClass, subject, year);
        String needle = null;
        if (search != null && !search.trim().isEmpty()) {
            String trimmed = search.trim();
            if (trimmed.length() > 100) {
                trimmed = trimmed.substring(0, 100);
            }
            needle = trimmed.toLowerCase(Locale.ROOT);
        }
        List<PyqPaperView> views = new java.util.ArrayList<>(papers.size());
        for (LearnPyqPaper p : papers) {
            if (needle != null && !matchesPaperMetadata(p, needle)) {
                continue;
            }
            views.add(toPaperView(p, access));
        }
        return views;
    }

    private boolean matchesPaperMetadata(LearnPyqPaper p, String needle) {
        return containsIgnoreCase(p.getTitle(), needle)
                || containsIgnoreCase(p.getSubject(), needle)
                || containsIgnoreCase(p.getTargetClass(), needle)
                || containsIgnoreCase(p.getPaperCode(), needle)
                || (p.getYear() != null && String.valueOf(p.getYear()).contains(needle));
    }

    private static boolean containsIgnoreCase(String value, String needle) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needle);
    }

    /**
     * Checks a user's selected option against a PYQ question on the server, enforcing Pro entitlement for paid papers.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> checkPyqQuestionAnswer(UUID questionId, String selectedOption, ViewerAccess access) {
        if (selectedOption == null || selectedOption.trim().isEmpty()) {
            throw new IllegalArgumentException("selectedOption is required");
        }
        LearnPyqQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("PYQ question not found: " + questionId));
        LearnPyqPaper paper = paperRepository.findById(q.getPaperId())
                .orElseThrow(() -> new ResourceNotFoundException("Question paper not found with ID: " + q.getPaperId()));
        if (!paper.isFree() && access == ViewerAccess.UNENTITLED) {
            throw new AccessDeniedException("Pro subscription required to check this question");
        }
        String expected = q.getCorrectOption() != null ? q.getCorrectOption().trim() : "";
        String submitted = selectedOption.trim();
        boolean isCorrect = !expected.isEmpty() && expected.equalsIgnoreCase(submitted);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("questionId", q.getId());
        res.put("correct", isCorrect);
        res.put("correctOption", q.getCorrectOption());
        res.put("modelAnswer", q.getModelAnswer());
        res.put("stepMarking", q.getStepMarkingJson());
        res.put("examinerTip", q.getExaminerTip());
        res.put("commonPitfall", q.getCommonPitfall());
        return res;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getPaperViewWithQuestions(UUID id, ViewerAccess access) {
        LearnPyqPaper paper = getPaperById(id);
        PyqPaperView paperView = toPaperView(paper, access);
        if (paperView.locked()) {
            return Map.of("paper", paperView, "questions", List.of());
        }
        List<PyqQuestionView> qViews = questionRepository.findByPaperIdOrderByQuestionNumberAsc(id).stream()
                .map(q -> new PyqQuestionView(
                        q.getId(), q.getPaperId(), q.getQuestionNumber(), q.getSection(),
                        q.getMarks(), q.getTopic(), q.getQuestionText(), q.getOptionsJson(),
                        q.getCorrectOption(), q.getModelAnswer(), q.getStepMarkingJson(),
                        q.getExaminerTip(), q.getCommonPitfall(), q.getCreatedAt()
                ))
                .toList();
        return Map.of("paper", paperView, "questions", qViews);
    }

    private PyqPaperView toPaperView(LearnPyqPaper p, ViewerAccess access) {
        String rawPdf = p.getPdfUrl();
        String rawSol = p.getSolutionPdfUrl();
        if (access == ViewerAccess.ADMIN) {
            String previewPdf = resolveSafely(rawPdf, p.getId());
            String previewSol = resolveSafely(rawSol, p.getId());
            return new PyqPaperView(
                    p.getId(), p.getTitle(), p.getTargetClass(), p.getSubject(), p.getYear(),
                    p.getPaperType(), p.getPaperCode(), p.getTotalMarks(), p.getDurationMins(),
                    p.getDifficulty(), p.isFree(), p.getTotalQuestions(), p.getGeneralInstructions(),
                    rawPdf, rawSol, previewPdf != null ? previewPdf : rawPdf, previewSol != null ? previewSol : rawSol,
                    p.getCreatedAt(), p.getUpdatedAt(), false
            );
        }
        if (!p.isFree() && access == ViewerAccess.UNENTITLED) {
            return new PyqPaperView(
                    p.getId(), p.getTitle(), p.getTargetClass(), p.getSubject(), p.getYear(),
                    p.getPaperType(), p.getPaperCode(), p.getTotalMarks(), p.getDurationMins(),
                    p.getDifficulty(), p.isFree(), p.getTotalQuestions(), p.getGeneralInstructions(),
                    null, null, null, null,
                    p.getCreatedAt(), p.getUpdatedAt(), true
            );
        }
        boolean pdfSignFailed = storageUrlResolver.isStorageUri(rawPdf);
        String resolvedPdf = resolveSafely(rawPdf, p.getId());
        String resolvedSol = resolveSafely(rawSol, p.getId());
        boolean locked = pdfSignFailed && resolvedPdf == null;
        return new PyqPaperView(
                p.getId(), p.getTitle(), p.getTargetClass(), p.getSubject(), p.getYear(),
                p.getPaperType(), p.getPaperCode(), p.getTotalMarks(), p.getDurationMins(),
                p.getDifficulty(), p.isFree(), p.getTotalQuestions(), p.getGeneralInstructions(),
                locked ? null : resolvedPdf, locked ? null : resolvedSol, null, null,
                p.getCreatedAt(), p.getUpdatedAt(), locked
        );
    }

    private String resolveSafely(String rawUrl, UUID paperId) {
        if (rawUrl == null || rawUrl.isBlank()) return null;
        if (!storageUrlResolver.isStorageUri(rawUrl)) return rawUrl;
        try {
            return storageUrlResolver.resolveForViewer(rawUrl, StorageUrlResolver.PDF_TTL_SECONDS);
        } catch (Exception e) {
            log.warn("Signed URL resolution failed for PYQ paper {}: {}", paperId, e.getMessage());
            return null;
        }
    }

    @EvictLearnPyqCache
    @Transactional
    public LearnPyqPaper togglePaperFree(UUID paperId, boolean isFree) {
        LearnPyqPaper paper = getPaperById(paperId);
        if (paper.isFree() && !isFree) {
            if (paper.getPdfUrl() != null) {
                paper.setPdfUrl(storageUrlResolver.movePublicUrlToPrivateIfManaged(paper.getPdfUrl(), "application/pdf"));
            }
            if (paper.getSolutionPdfUrl() != null) {
                paper.setSolutionPdfUrl(storageUrlResolver.movePublicUrlToPrivateIfManaged(paper.getSolutionPdfUrl(), "application/pdf"));
            }
        }
        paper.setFree(isFree);
        return paperRepository.save(paper);
    }

    @EvictLearnPyqCache
    @Transactional
    public LearnPyqPaper createPaper(CreatePyqPaperRequest request) {
        if (request.getTitle() == null || request.getTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Paper title is required");
        }
        if (request.getTargetClass() == null || request.getTargetClass().trim().isEmpty()) {
            throw new IllegalArgumentException("Target class is required");
        }
        if (request.getSubject() == null || request.getSubject().trim().isEmpty()) {
            throw new IllegalArgumentException("Subject is required");
        }

        LearnPyqPaper paper = new LearnPyqPaper();
        paper.setTitle(request.getTitle().trim());
        paper.setTargetClass(request.getTargetClass().trim());
        paper.setSubject(request.getSubject().trim());
        paper.setYear(request.getYear() != null ? request.getYear() : 2024);
        paper.setPaperType(request.getPaperType() != null ? request.getPaperType() : "BOARD_EXAM");
        paper.setPaperCode(request.getPaperCode() != null ? request.getPaperCode().trim() : "");
        paper.setTotalMarks(request.getTotalMarks() != null ? request.getTotalMarks() : 80);
        paper.setDurationMins(request.getDurationMins() != null ? request.getDurationMins() : 180);
        paper.setDifficulty(request.getDifficulty() != null ? request.getDifficulty() : "MODERATE");
        paper.setFree(request.getIsFree() == null || request.getIsFree());
        paper.setTotalQuestions(request.getTotalQuestions() != null ? request.getTotalQuestions() : 0);
        paper.setPdfUrl(request.getPdfUrl());
        paper.setSolutionPdfUrl(request.getSolutionPdfUrl());

        if (request.getGeneralInstructions() != null && !request.getGeneralInstructions().isEmpty()) {
            try {
                paper.setGeneralInstructions(objectMapper.writeValueAsString(request.getGeneralInstructions()));
            } catch (Exception e) {
                paper.setGeneralInstructions("[]");
            }
        }

        return paperRepository.save(paper);
    }

    @EvictLearnPyqCache
    @Transactional
    public LearnPyqPaper uploadPaperPdf(UUID paperId, MultipartFile file) {
        LearnPyqPaper paper = getPaperById(paperId);
        String url = storePdfFile(paperId, "question-paper", file, paper.isFree());
        paper.setPdfUrl(url);
        return paperRepository.save(paper);
    }

    @EvictLearnPyqCache
    @Transactional
    public LearnPyqPaper uploadSolutionPdf(UUID paperId, MultipartFile file) {
        LearnPyqPaper paper = getPaperById(paperId);
        String url = storePdfFile(paperId, "solution", file, paper.isFree());
        paper.setSolutionPdfUrl(url);
        return paperRepository.save(paper);
    }

    @EvictLearnPyqCache
    @Transactional
    public void deletePaper(UUID paperId) {
        if (!paperRepository.existsById(paperId)) {
            throw new RuntimeException("Paper not found: " + paperId);
        }
        questionRepository.deleteByPaperId(paperId);
        paperRepository.deleteById(paperId);
    }

    @EvictLearnPyqCache
    @Transactional
    public LearnPyqQuestion updateQuestion(UUID questionId, Map<String, Object> updates) {
        LearnPyqQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new RuntimeException("Question not found with ID: " + questionId));

        if (updates.containsKey("questionText") && updates.get("questionText") != null) {
            q.setQuestionText(updates.get("questionText").toString());
        }
        if (updates.containsKey("questionNumber") && updates.get("questionNumber") != null) {
            q.setQuestionNumber(Integer.parseInt(updates.get("questionNumber").toString()));
        }
        if (updates.containsKey("section") && updates.get("section") != null) {
            q.setSection(updates.get("section").toString());
        }
        if (updates.containsKey("marks") && updates.get("marks") != null) {
            q.setMarks(Integer.parseInt(updates.get("marks").toString()));
        }
        if (updates.containsKey("topic") && updates.get("topic") != null) {
            q.setTopic(updates.get("topic").toString());
        }
        if (updates.containsKey("correctOption")) {
            Object opt = updates.get("correctOption");
            q.setCorrectOption(opt != null ? opt.toString() : null);
        }
        if (updates.containsKey("options")) {
            try {
                Object opts = updates.get("options");
                if (opts instanceof String) {
                    q.setOptionsJson((String) opts);
                } else {
                    q.setOptionsJson(objectMapper.writeValueAsString(opts));
                }
            } catch (Exception e) {
                log.warn("Failed to serialize options: {}", e.getMessage());
            }
        }
        if (updates.containsKey("modelAnswer") && updates.get("modelAnswer") != null) {
            q.setModelAnswer(updates.get("modelAnswer").toString());
        }
        if (updates.containsKey("stepMarking")) {
            try {
                Object steps = updates.get("stepMarking");
                if (steps instanceof String) {
                    q.setStepMarkingJson((String) steps);
                } else {
                    q.setStepMarkingJson(objectMapper.writeValueAsString(steps));
                }
            } catch (Exception e) {
                log.warn("Failed to serialize step marking: {}", e.getMessage());
            }
        }
        if (updates.containsKey("examinerTip")) {
            Object tip = updates.get("examinerTip");
            q.setExaminerTip(tip != null ? tip.toString() : "");
        }
        if (updates.containsKey("commonPitfall")) {
            Object pit = updates.get("commonPitfall");
            q.setCommonPitfall(pit != null ? pit.toString() : "");
        }

        return questionRepository.save(q);
    }

    @EvictLearnPyqCache
    @Transactional
    public void deleteQuestion(UUID questionId) {
        LearnPyqQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new RuntimeException("Question not found with ID: " + questionId));
        UUID paperId = q.getPaperId();
        questionRepository.delete(q);

        paperRepository.findById(paperId).ifPresent(p -> {
            long remaining = questionRepository.countByPaperId(paperId);
            p.setTotalQuestions((int) remaining);
            paperRepository.save(p);
        });
    }

    private String storePdfFile(UUID paperId, String prefix, MultipartFile file, boolean isFree) {
        String filename = file.getOriginalFilename();
        if (filename == null || filename.trim().isEmpty()) {
            filename = prefix + ".pdf";
        }
        byte[] rawBytes;
        try {
            rawBytes = pdfWatermarkSanitizerService.sanitizePdf(file.getBytes()).bytes();
        } catch (IOException ex) {
            throw new RuntimeException("Failed to read PDF upload bytes: " + ex.getMessage(), ex);
        }
        return storeSanitizedPdfBytes(paperId, prefix, filename, file.getContentType(), rawBytes, isFree);
    }

    private String storeSanitizedPdfBytes(UUID paperId, String prefix, String filename, String contentType, byte[] pdfBytes, boolean isFree) {
        String path = "pyq-papers/" + paperId + "/" + prefix + "_" + filename;
        String bucket = isFree ? storageUrlResolver.getPublicBucket() : storageUrlResolver.getPrivateBucket();

        try {
            log.info("Uploading sanitized PDF to Supabase Storage bucket '{}': path={}", bucket, path);
            String supabaseUrl = storageService.uploadFile(bucket, path, pdfBytes, contentType != null ? contentType : "application/pdf");
            if (isFree) {
                log.info("PDF successfully stored on Supabase: {}", supabaseUrl);
                return supabaseUrl;
            }
            String storedUri = StorageUrlResolver.STORAGE_PREFIX + bucket + "/" + path;
            log.info("Paid PDF stored in private bucket: {}", storedUri);
            return storedUri;
        } catch (Exception e) {
            if (!isFree) {
                throw new RuntimeException("Private storage upload failed for paid PYQ PDF: " + e.getMessage(), e);
            }
            log.warn("Supabase upload failed ({}). Storing locally as fallback", e.getMessage(), e);
            return saveBytesLocally(paperId, prefix, filename, pdfBytes);
        }
    }

    private String saveBytesLocally(UUID paperId, String prefix, String originalFilename, byte[] pdfBytes) {
        try {
            // Check potential paths for frontend/public/pyq-papers/uploads/
            Path uploadDir = Paths.get("devlens-ai", "frontend", "public", "pyq-papers", "uploads", paperId.toString());
            if (!Files.exists(Paths.get("devlens-ai")) && Files.exists(Paths.get("..", "frontend", "public"))) {
                uploadDir = Paths.get("..", "frontend", "public", "pyq-papers", "uploads", paperId.toString());
            } else if (!Files.exists(uploadDir.getParent()) && Files.exists(Paths.get("frontend", "public"))) {
                uploadDir = Paths.get("frontend", "public", "pyq-papers", "uploads", paperId.toString());
            }
            Files.createDirectories(uploadDir);

            String safeName = prefix + "_" + originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path targetFile = uploadDir.resolve(safeName);
            Files.write(targetFile.toAbsolutePath(), pdfBytes);

            log.info("Saved sanitized PDF locally to: {}", targetFile.toAbsolutePath());
            return "/pyq-papers/uploads/" + paperId + "/" + safeName;
        } catch (IOException ex) {
            log.error("Failed to save PDF locally: {}", ex.getMessage(), ex);
            throw new RuntimeException("Failed to store PDF file: " + ex.getMessage());
        }
    }

    /**
     * Scans existing uploaded PYQ & study-note PDFs in storage, removes third-party watermarks
     * if present, and updates their URLs to the sanitized copy.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void sanitizeExistingStoredPdfsOnStartup() {
        if (!startupPdfSanitizeSweepEnabled) {
            log.debug("Skipping startup PDF watermark sweep (app.startup.pdf-sanitize-sweep-enabled=false)");
            return;
        }
        Thread worker = new Thread(() -> {
            try {
                Map<String, Object> summary = sanitizeAllExistingStoredPdfs();
                log.info("Background PDF watermark sanitization finished: {}", summary);
            } catch (Exception e) {
                log.debug("Skipped background PDF watermark sweep: {}", e.getMessage());
            }
        }, "pdf-watermark-sanitizer");
        worker.setDaemon(true);
        worker.start();
    }

    @EvictLearnPyqCache
    public Map<String, Object> sanitizeAllExistingStoredPdfs() {
        int scanned = 0;
        int cleaned = 0;

        List<LearnPyqPaper> papers = paperRepository.findAll();
        for (LearnPyqPaper paper : papers) {
            boolean updated = false;
            if (isStoredRemoteOrUploadPdf(paper.getPdfUrl())) {
                scanned++;
                String cleanUrl = fetchSanitizeAndReupload(paper.getPdfUrl(), "pyq-papers/" + paper.getId() + "/question-paper_clean.pdf");
                if (cleanUrl != null) {
                    paper.setPdfUrl(cleanUrl);
                    updated = true;
                    cleaned++;
                }
            }
            if (isStoredRemoteOrUploadPdf(paper.getSolutionPdfUrl())) {
                scanned++;
                String cleanUrl = fetchSanitizeAndReupload(paper.getSolutionPdfUrl(), "pyq-papers/" + paper.getId() + "/solution_clean.pdf");
                if (cleanUrl != null) {
                    paper.setSolutionPdfUrl(cleanUrl);
                    updated = true;
                    cleaned++;
                }
            }
            if (updated) {
                paperRepository.save(paper);
            }
        }

        List<LearnContentItem> contentItems = contentItemRepository.findAll();
        for (LearnContentItem item : contentItems) {
            if (("NOTES_PDF".equalsIgnoreCase(item.getType()) || "PDF".equalsIgnoreCase(item.getType()))
                    && isStoredRemoteOrUploadPdf(item.getContentUrl())) {
                scanned++;
                String cleanUrl = fetchSanitizeAndReupload(item.getContentUrl(), "study-materials/" + item.getTopicId() + "/notes_clean.pdf");
                if (cleanUrl != null) {
                    item.setContentUrl(cleanUrl);
                    contentItemRepository.save(item);
                    cleaned++;
                }
            }
        }
        return Map.of("scanned", scanned, "cleaned", cleaned);
    }

    private boolean isStoredRemoteOrUploadPdf(String url) {
        if (url == null || url.isBlank()) return false;
        String lower = url.toLowerCase();
        return (lower.startsWith(StorageUrlResolver.STORAGE_PREFIX)
                || lower.startsWith("http://")
                || lower.startsWith("https://")
                || lower.startsWith("/pyq-papers/uploads/"))
                && !lower.contains("_clean.pdf");
    }

    private String fetchSanitizeAndReupload(String sourceUrl, String targetStoragePath) {
        try {
            byte[] originalBytes = loadPdfBytes(sourceUrl);
            if (originalBytes == null || originalBytes.length < 8) return null;
            PdfWatermarkSanitizerService.SanitizeResult result = pdfWatermarkSanitizerService.sanitizePdf(originalBytes);
            if (!result.modified()) return null;
            if (storageUrlResolver.isStorageUri(sourceUrl)) {
                String bucket = storageUrlResolver.parseStorageUri(sourceUrl).bucket();
                storageService.uploadFile(bucket, targetStoragePath, result.bytes(), "application/pdf");
                return StorageUrlResolver.STORAGE_PREFIX + bucket + "/" + targetStoragePath;
            }
            return storageService.uploadFile(storageUrlResolver.getPublicBucket(), targetStoragePath, result.bytes(), "application/pdf");
        } catch (Exception e) {
            log.warn("Could not sanitize existing PDF '{}': {}", sourceUrl, e.getMessage());
            return null;
        }
    }

    private byte[] loadPdfBytes(String sourceUrl) throws IOException {
        if (storageUrlResolver.isStorageUri(sourceUrl)) {
            return storageUrlResolver.downloadStorageBytes(sourceUrl);
        }
        if (sourceUrl.startsWith("http://") || sourceUrl.startsWith("https://")) {
            try (InputStream in = URI.create(sourceUrl).toURL().openStream()) {
                return in.readAllBytes();
            }
        }
        String rel = sourceUrl.startsWith("/") ? sourceUrl.substring(1) : sourceUrl;
        for (Path base : List.of(
                Paths.get("devlens-ai", "frontend", "public"),
                Paths.get("..", "frontend", "public"),
                Paths.get("frontend", "public")
        )) {
            Path candidate = base.resolve(rel);
            if (Files.exists(candidate)) {
                return Files.readAllBytes(candidate);
            }
        }
        return null;
    }
}
