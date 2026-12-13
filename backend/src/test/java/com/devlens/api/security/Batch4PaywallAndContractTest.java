package com.devlens.api.security;

import com.devlens.api.service.storage.StorageService;
import com.devlens.learn.dto.ContentItemView;
import com.devlens.learn.dto.PyqPaperView;
import com.devlens.learn.dto.PyqQuestionView;
import com.devlens.learn.dto.QuestionView;
import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import com.devlens.learn.security.LearnUserPrincipal;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.cache.CacheManager;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Batch4PaywallAndContractTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private EntityManagerFactory entityManagerFactory;
    @Autowired private CacheManager cacheManager;

    @Autowired private LearnUserRepository learnUserRepository;
    @Autowired private LearnExamTypeRepository examTypeRepository;
    @Autowired private LearnSubjectRepository subjectRepository;
    @Autowired private LearnChapterRepository chapterRepository;
    @Autowired private LearnTopicRepository topicRepository;
    @Autowired private LearnContentItemRepository contentItemRepository;
    @Autowired private LearnQuestionRepository questionRepository;
    @Autowired private LearnPyqPaperRepository pyqPaperRepository;
    @Autowired private LearnPyqQuestionRepository pyqQuestionRepository;

    @MockBean private JavaMailSender javaMailSender;
    @MockBean private StorageService storageService;

    private LearnUser freeUser;
    private LearnUser expiredProUser;
    private LearnUser activeProUser;

    private LearnChapter emptyChapter;
    private LearnChapter mixedChapter;
    private LearnChapter allFreeChapter;

    private LearnTopic mixedTopic;
    private LearnTopic allFreeTopic;

    private LearnContentItem paidPdfItem;
    private LearnContentItem paidVideoItem;
    private LearnContentItem freePdfItem;

    private LearnQuestion mixedQuestion;
    private LearnQuestion freeQuestion;

    private LearnPyqPaper paidPaper;
    private LearnPyqPaper freePaper;

    @BeforeEach
    void setUp() {
        pyqQuestionRepository.deleteAll();
        pyqPaperRepository.deleteAll();
        questionRepository.deleteAll();
        contentItemRepository.deleteAll();
        topicRepository.deleteAll();
        chapterRepository.deleteAll();
        subjectRepository.deleteAll();
        examTypeRepository.deleteAll();
        learnUserRepository.deleteAll();

        cacheManager.getCacheNames().forEach(n -> {
            var c = cacheManager.getCache(n);
            if (c != null) c.clear();
        });

        when(storageService.createSignedUrl(anyString(), anyString(), anyInt()))
                .thenAnswer(inv -> "https://signed.example.com/" + inv.getArgument(0) + "/" + inv.getArgument(1) + "?token=sig123");

        freeUser = new LearnUser();
        freeUser.setEmail("free@test.com");
        freeUser.setPasswordHash("hashed");
        freeUser.setFullName("Free");
        freeUser.setSubscriptionPlan("FREE");
        freeUser = learnUserRepository.save(freeUser);

        expiredProUser = new LearnUser();
        expiredProUser.setEmail("expired@test.com");
        expiredProUser.setPasswordHash("hashed");
        expiredProUser.setFullName("Expired");
        expiredProUser.setSubscriptionPlan("PRO");
        expiredProUser.setSubscribedUntil(LocalDateTime.now().minusDays(2));
        expiredProUser = learnUserRepository.save(expiredProUser);

        activeProUser = new LearnUser();
        activeProUser.setEmail("pro@test.com");
        activeProUser.setPasswordHash("hashed");
        activeProUser.setFullName("Pro");
        activeProUser.setSubscriptionPlan("PRO");
        activeProUser.setSubscribedUntil(LocalDateTime.now().plusDays(30));
        activeProUser = learnUserRepository.save(activeProUser);

        LearnExamType exam = new LearnExamType();
        exam.setName("Class 12");
        exam.setSlug("class-12-" + UUID.randomUUID().toString().substring(0, 6));
        exam.setCategory("BOARD");
        exam = examTypeRepository.save(exam);

        LearnSubject sub = new LearnSubject();
        sub.setExamTypeId(exam.getId());
        sub.setName("Physics");
        sub = subjectRepository.save(sub);

        emptyChapter = new LearnChapter();
        emptyChapter.setSubjectId(sub.getId());
        emptyChapter.setTitle("Empty Chapter");
        emptyChapter.setOrderIndex(1);
        emptyChapter = chapterRepository.save(emptyChapter);

        mixedChapter = new LearnChapter();
        mixedChapter.setSubjectId(sub.getId());
        mixedChapter.setTitle("Electrostatics");
        mixedChapter.setOrderIndex(2);
        mixedChapter = chapterRepository.save(mixedChapter);

        allFreeChapter = new LearnChapter();
        allFreeChapter.setSubjectId(sub.getId());
        allFreeChapter.setTitle("Units and Measurements");
        allFreeChapter.setOrderIndex(3);
        allFreeChapter = chapterRepository.save(allFreeChapter);

        LearnTopic emptyChTopic = new LearnTopic();
        emptyChTopic.setChapterId(emptyChapter.getId());
        emptyChTopic.setTitle("Empty Topic");
        emptyChTopic.setOrderIndex(1);
        topicRepository.save(emptyChTopic);

        mixedTopic = new LearnTopic();
        mixedTopic.setChapterId(mixedChapter.getId());
        mixedTopic.setTitle("Gauss Law");
        mixedTopic.setOrderIndex(1);
        mixedTopic = topicRepository.save(mixedTopic);

        allFreeTopic = new LearnTopic();
        allFreeTopic.setChapterId(allFreeChapter.getId());
        allFreeTopic.setTitle("SI Units");
        allFreeTopic.setOrderIndex(1);
        allFreeTopic = topicRepository.save(allFreeTopic);

        freePdfItem = new LearnContentItem();
        freePdfItem.setTopicId(allFreeTopic.getId());
        freePdfItem.setType("NOTES_PDF");
        freePdfItem.setTitle("Free Notes");
        freePdfItem.setContentUrl("https://bwcjpfkzisxuskpxbpxp.supabase.co/storage/v1/object/public/devlens-storage/study-materials/free.pdf");
        freePdfItem.setFree(true);
        freePdfItem.setOrderIndex(1);
        freePdfItem = contentItemRepository.save(freePdfItem);

        LearnContentItem mixedFree = new LearnContentItem();
        mixedFree.setTopicId(mixedTopic.getId());
        mixedFree.setType("VIDEO");
        mixedFree.setTitle("Free Intro");
        mixedFree.setContentUrl("https://youtube.com/watch?v=abc123");
        mixedFree.setFree(true);
        mixedFree.setOrderIndex(1);
        contentItemRepository.save(mixedFree);

        paidPdfItem = new LearnContentItem();
        paidPdfItem.setTopicId(mixedTopic.getId());
        paidPdfItem.setType("NOTES_PDF");
        paidPdfItem.setTitle("Pro Notes");
        paidPdfItem.setContentUrl("storage://devlens-private/study-materials/gauss-pro.pdf");
        paidPdfItem.setFree(false);
        paidPdfItem.setOrderIndex(2);
        paidPdfItem = contentItemRepository.save(paidPdfItem);

        paidVideoItem = new LearnContentItem();
        paidVideoItem.setTopicId(mixedTopic.getId());
        paidVideoItem.setType("VIDEO");
        paidVideoItem.setTitle("Pro Video");
        paidVideoItem.setContentUrl("storage://devlens-private/videos/gauss-pro.mp4");
        paidVideoItem.setFree(false);
        paidVideoItem.setOrderIndex(3);
        paidVideoItem = contentItemRepository.save(paidVideoItem);

        mixedQuestion = new LearnQuestion();
        mixedQuestion.setTopicId(mixedTopic.getId());
        mixedQuestion.setQuestionText("Secret Paid Q?");
        mixedQuestion.setOptionsJson("{\"A\":\"1\",\"B\":\"2\"}");
        mixedQuestion.setCorrectAnswer("A");
        mixedQuestion.setExplanation("Secret explanation");
        mixedQuestion.setMarks(4);
        mixedQuestion.setNegativeMarks(new BigDecimal("1.00"));
        mixedQuestion = questionRepository.save(mixedQuestion);

        freeQuestion = new LearnQuestion();
        freeQuestion.setTopicId(allFreeTopic.getId());
        freeQuestion.setQuestionText("Free Q?");
        freeQuestion.setOptionsJson("{\"A\":\"1\",\"B\":\"2\"}");
        freeQuestion.setCorrectAnswer("B");
        freeQuestion.setExplanation("Free explanation");
        freeQuestion = questionRepository.save(freeQuestion);

        paidPaper = new LearnPyqPaper();
        paidPaper.setTitle("Paid JEE Paper");
        paidPaper.setTargetClass("JEE Mains");
        paidPaper.setSubject("Physics");
        paidPaper.setYear(2024);
        paidPaper.setFree(false);
        paidPaper.setPdfUrl("storage://devlens-private/pyq/paid.pdf");
        paidPaper.setSolutionPdfUrl("storage://devlens-private/pyq/paid-sol.pdf");
        paidPaper = pyqPaperRepository.save(paidPaper);

        LearnPyqQuestion pq = new LearnPyqQuestion();
        pq.setPaperId(paidPaper.getId());
        pq.setQuestionNumber(1);
        pq.setQuestionText("Paid PYQ Text");
        pq.setCorrectOption("C");
        pq.setModelAnswer("Paid Model Answer");
        pyqQuestionRepository.save(pq);

        freePaper = new LearnPyqPaper();
        freePaper.setTitle("Free CBSE Paper");
        freePaper.setTargetClass("Class 12");
        freePaper.setSubject("Physics");
        freePaper.setYear(2024);
        freePaper.setFree(true);
        freePaper.setPdfUrl("https://bwcjpfkzisxuskpxbpxp.supabase.co/storage/v1/object/public/devlens-storage/pyq-papers/free.pdf");
        freePaper = pyqPaperRepository.save(freePaper);
    }

    private UserPrincipal adminPrincipal() {
        return new UserPrincipal(UUID.randomUUID(), "admin@test.com", "hash",
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")), java.util.Collections.emptyMap());
    }

    private LearnUserPrincipal learnPrincipal(LearnUser u) {
        return new LearnUserPrincipal(u.getId(), u.getEmail(), "hash",
                List.of(new SimpleGrantedAuthority("ROLE_LEARN_USER")));
    }

    @Test
    void jsonContractMatchesEntityTypesAndFrontendIsXProperties() throws Exception {
        JsonNode oldItem = objectMapper.readTree(objectMapper.writeValueAsString(freePdfItem));
        ContentItemView dtoItem = new ContentItemView(
                freePdfItem.getId(), freePdfItem.getTopicId(), freePdfItem.getType(), freePdfItem.getTitle(),
                freePdfItem.getContentUrl(), null, freePdfItem.isFree(), freePdfItem.getOrderIndex(),
                freePdfItem.getDurationSeconds(), freePdfItem.getCreatedAt(), false, false
        );
        JsonNode newItem = objectMapper.readTree(objectMapper.writeValueAsString(dtoItem));
        // Old entity serialized boolean isFree as "free"; ContentUploadPage & TopicStudyPage read "isFree"
        assertTrue(oldItem.has("free") && oldItem.get("free").isBoolean());
        assertTrue(newItem.has("isFree") && newItem.get("isFree").isBoolean());
        assertEquals(oldItem.get("id").isTextual(), newItem.get("id").isTextual());

        JsonNode oldQ = objectMapper.readTree(objectMapper.writeValueAsString(mixedQuestion));
        QuestionView dtoQ = new QuestionView(
                mixedQuestion.getId(), mixedQuestion.getTopicId(), mixedQuestion.getQuestionText(),
                mixedQuestion.getOptionsJson(), mixedQuestion.getCorrectAnswer(), mixedQuestion.getQuestionType(),
                mixedQuestion.getSubject(), mixedQuestion.getChapter(), mixedQuestion.getMarks(),
                mixedQuestion.getNegativeMarks(), mixedQuestion.getPartialMarkingRule(),
                mixedQuestion.getToleranceMin(), mixedQuestion.getToleranceMax(),
                mixedQuestion.getSyllabusTag(), mixedQuestion.getModelAnswer(), mixedQuestion.getMarkingSchemeJson(),
                mixedQuestion.getCasePassage(), mixedQuestion.getParentCaseId(), mixedQuestion.getExplanation(),
                mixedQuestion.getDifficulty(), mixedQuestion.getSourceYear(), mixedQuestion.isVerified(),
                mixedQuestion.getCreatedAt(), false
        );
        JsonNode newQ = objectMapper.readTree(objectMapper.writeValueAsString(dtoQ));
        // boolean isVerified -> "verified" on both old entity and DTO
        assertTrue(oldQ.has("verified") && oldQ.get("verified").isBoolean());
        assertTrue(newQ.has("verified") && newQ.get("verified").isBoolean());
        assertTrue(oldQ.get("marks").isIntegralNumber() && newQ.get("marks").isIntegralNumber());
        assertTrue(oldQ.get("negativeMarks").isNumber() && newQ.get("negativeMarks").isNumber());

        JsonNode oldPaper = objectMapper.readTree(objectMapper.writeValueAsString(paidPaper));
        PyqPaperView dtoPaper = new PyqPaperView(
                paidPaper.getId(), paidPaper.getTitle(), paidPaper.getTargetClass(), paidPaper.getSubject(),
                paidPaper.getYear(), paidPaper.getPaperType(), paidPaper.getPaperCode(), paidPaper.getTotalMarks(),
                paidPaper.getDurationMins(), paidPaper.getDifficulty(), paidPaper.isFree(),
                paidPaper.getTotalQuestions(), paidPaper.getGeneralInstructions(), paidPaper.getPdfUrl(),
                paidPaper.getSolutionPdfUrl(), null, null, paidPaper.getCreatedAt(), paidPaper.getUpdatedAt(), false
        );
        JsonNode newPaper = objectMapper.readTree(objectMapper.writeValueAsString(dtoPaper));
        // PyqHubPage & AdminPyqManagePage read "free"
        assertTrue(oldPaper.has("free") && oldPaper.get("free").isBoolean());
        assertTrue(newPaper.has("free") && newPaper.get("free").isBoolean());
        assertTrue(newPaper.get("year").isIntegralNumber());
    }

    @Test
    void adminGetsRawUrlsAndPreviewUrlAndEditRoundTripPreservesStoredUrl() throws Exception {
        mockMvc.perform(get("/api/v1/learn/content/topics/" + mixedTopic.getId() + "/items")
                        .with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id=='" + paidPdfItem.getId() + "')].contentUrl").value(hasItem("storage://devlens-private/study-materials/gauss-pro.pdf")))
                .andExpect(jsonPath("$[?(@.id=='" + paidPdfItem.getId() + "')].previewUrl").value(hasItem(containsString("https://signed.example.com/devlens-private/"))))
                .andExpect(jsonPath("$[?(@.id=='" + paidPdfItem.getId() + "')].locked").value(hasItem(false)));

        mockMvc.perform(get("/api/v1/learn/pyq").with(user(adminPrincipal())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id=='" + paidPaper.getId() + "')].pdfUrl").value(hasItem("storage://devlens-private/pyq/paid.pdf")))
                .andExpect(jsonPath("$[?(@.id=='" + paidPaper.getId() + "')].previewPdfUrl").value(hasItem(containsString("https://signed.example.com/devlens-private/"))));

        // Edit round-trip ignoring previewUrl
        mockMvc.perform(put("/api/v1/learn/admin/content/" + paidVideoItem.getId())
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Pro Video Updated\",\"previewUrl\":\"https://signed.example.com/fake?token=1\"}"))
                .andExpect(status().isOk());

        LearnContentItem reloaded = contentItemRepository.findById(paidVideoItem.getId()).orElseThrow();
        assertEquals("Pro Video Updated", reloaded.getTitle());
        assertEquals("storage://devlens-private/videos/gauss-pro.mp4", reloaded.getContentUrl());

        // Reject temporary signed URL passed as videoUrl
        mockMvc.perform(put("/api/v1/learn/admin/content/" + paidVideoItem.getId())
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"videoUrl\":\"https://x.supabase.co/storage/v1/object/sign/devlens-private/v.mp4?token=abc\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void freeToPaidToggleMovesFileToPrivateBucketOrBlocksOnFailure() throws Exception {
        // 1. Failure blocks toggle
        doThrow(new IllegalStateException("Supabase unreachable"))
                .when(storageService).moveFile(eq("devlens-storage"), eq("study-materials/free.pdf"), eq("devlens-private"), eq("study-materials/free.pdf"), isNull());

        mockMvc.perform(put("/api/v1/learn/admin/content/" + freePdfItem.getId())
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isFree\":false}"))
                .andExpect(status().isConflict());
        assertTrue(contentItemRepository.findById(freePdfItem.getId()).orElseThrow().isFree());

        // 2. Success moves file and rewrites URL to storage://
        doNothing().when(storageService).moveFile(eq("devlens-storage"), eq("study-materials/free.pdf"), eq("devlens-private"), eq("study-materials/free.pdf"), isNull());
        mockMvc.perform(put("/api/v1/learn/admin/content/" + freePdfItem.getId())
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isFree\":false}"))
                .andExpect(status().isOk());

        LearnContentItem movedItem = contentItemRepository.findById(freePdfItem.getId()).orElseThrow();
        assertFalse(movedItem.isFree());
        assertEquals("storage://devlens-private/study-materials/free.pdf", movedItem.getContentUrl());

        // 3. PYQ paper free -> paid toggle
        doNothing().when(storageService).moveFile(eq("devlens-storage"), eq("pyq-papers/free.pdf"), eq("devlens-private"), eq("pyq-papers/free.pdf"), eq("application/pdf"));
        mockMvc.perform(patch("/api/v1/learn/admin/pyq/" + freePaper.getId() + "/access")
                        .with(user(adminPrincipal()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"isFree\":false}"))
                .andExpect(status().isOk());

        LearnPyqPaper movedPaper = pyqPaperRepository.findById(freePaper.getId()).orElseThrow();
        assertFalse(movedPaper.isFree());
        assertEquals("storage://devlens-private/pyq-papers/free.pdf", movedPaper.getPdfUrl());
    }

    @Test
    void paywallGatesUnentitledUsersAndLazyAccessUrlAndZeroDbUpdatesOnReads() throws Exception {
        SessionFactory sf = entityManagerFactory.unwrap(SessionFactory.class);
        Statistics stats = sf.getStatistics();
        stats.setStatisticsEnabled(true);
        stats.clear();

        // Guest, Free, and Expired-Pro must NEVER see paid URLs/answers
        for (var authUser : List.<Object>of("GUEST", freeUser, expiredProUser)) {
            var reqItems = get("/api/v1/learn/content/topics/" + mixedTopic.getId() + "/items");
            if (authUser instanceof LearnUser u) reqItems = reqItems.with(user(learnPrincipal(u)));
            MvcResult res = mockMvc.perform(reqItems)
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", containsString("no-store")))
                    .andReturn();
            String body = res.getResponse().getContentAsString();
            assertFalse(body.contains("gauss-pro.pdf"));
            assertFalse(body.contains("gauss-pro.mp4"));

            var reqQ = get("/api/v1/learn/content/topics/" + mixedTopic.getId() + "/questions");
            if (authUser instanceof LearnUser u) reqQ = reqQ.with(user(learnPrincipal(u)));
            MvcResult qRes = mockMvc.perform(reqQ).andExpect(status().isOk()).andReturn();
            String qBody = qRes.getResponse().getContentAsString();
            assertFalse(qBody.contains("Secret Paid Q?"));
            assertFalse(qBody.contains("Secret explanation"));

            var reqPyq = get("/api/v1/learn/pyq/" + paidPaper.getId());
            if (authUser instanceof LearnUser u) reqPyq = reqPyq.with(user(learnPrincipal(u)));
            MvcResult pyqRes = mockMvc.perform(reqPyq).andExpect(status().isOk()).andReturn();
            String pyqBody = pyqRes.getResponse().getContentAsString();
            assertFalse(pyqBody.contains("Paid PYQ Text"));
            assertFalse(pyqBody.contains("Paid Model Answer"));
            assertFalse(pyqBody.contains("paid.pdf"));
        }

        // /questions/{id}/check: 403 for guest on locked question, 200 on all-free topic
        mockMvc.perform(post("/api/v1/learn/content/questions/" + mixedQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedAnswer\":\"A\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/learn/content/questions/" + freeQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedAnswer\":\"B\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true));

        // Active-Pro: video is lazy-signed via /access-url (no-store), guest gets 403
        mockMvc.perform(get("/api/v1/learn/content/topics/" + mixedTopic.getId() + "/items")
                        .with(user(learnPrincipal(activeProUser))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id=='" + paidVideoItem.getId() + "')].requiresSignedUrl").value(hasItem(true)))
                .andExpect(jsonPath("$[?(@.id=='" + paidVideoItem.getId() + "')].contentUrl").value(hasItem(nullValue())));

        mockMvc.perform(get("/api/v1/learn/content/items/" + paidVideoItem.getId() + "/access-url"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/learn/content/items/" + paidVideoItem.getId() + "/access-url")
                        .with(user(learnPrincipal(activeProUser))))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")))
                .andExpect(jsonPath("$.url").value(containsString("https://signed.example.com/devlens-private/videos/gauss-pro.mp4")));

        // Chapter notes PDF gating: empty -> 403, mixed -> 403, all-free -> 200, unresolved -> 200 meta-pdf
        mockMvc.perform(get("/api/v1/learn/content/chapters/" + emptyChapter.getId() + "/notes-pdf"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/learn/content/chapters/" + mixedChapter.getId() + "/notes-pdf"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/learn/content/chapters/" + allFreeChapter.getId() + "/notes-pdf"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));
        mockMvc.perform(get("/api/v1/learn/content/chapters/c11-nonexistent/notes-pdf?chapterTitle=Motion"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "inline; filename=\"PrepLens_Chapter_Notes_c11-nonexistent.pdf\""));

        // Zero entity UPDATEs during read calls
        assertEquals(0, stats.getEntityUpdateCount());
    }
}
