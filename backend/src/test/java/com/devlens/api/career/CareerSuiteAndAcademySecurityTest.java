package com.devlens.api.career;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.lms.Certificate;
import com.devlens.api.entity.lms.CertificateType;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.Enrollment;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.entity.lms.Module;
import com.devlens.api.entity.lms.ModuleType;
import com.devlens.api.entity.lms.ProgressStatus;
import com.devlens.api.entity.lms.UserProgress;
import com.devlens.api.dto.lms.PracticeSetResultDto;
import com.devlens.api.dto.lms.PracticeSetSubmissionDto;
import com.devlens.api.repository.lms.CertificateRepository;
import com.devlens.api.controller.lms.CertificateController;
import com.devlens.api.controller.lms.CoursePlayerController;
import com.devlens.api.controller.lms.GamificationController;
import com.devlens.api.entity.lms.GamificationProfile;
import com.devlens.api.exception.AiRateLimitException;
import com.devlens.api.interview.InterviewEvaluationRequest;
import com.devlens.api.interview.InterviewEvaluationResponse;
import com.devlens.api.interview.InterviewService;
import com.devlens.api.interview.InterviewSession;
import com.devlens.api.interview.InterviewSessionRepository;
import com.devlens.api.interview.InterviewSessionRequest;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.lms.GamificationProfileRepository;
import com.devlens.api.repository.lms.ModuleRepository;
import com.devlens.api.repository.lms.UserProgressRepository;
import com.devlens.api.resume.Resume;
import com.devlens.api.resume.ResumeController;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.resume.ResumeService;
import com.devlens.api.security.UserPrincipal;
import com.devlens.api.roadmap.Roadmap;
import com.devlens.api.roadmap.RoadmapRepository;
import com.devlens.api.roadmap.RoadmapService;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.service.GamificationService;
import com.devlens.api.service.GroqClientService;
import com.devlens.api.service.lms.CertificateService;
import com.devlens.api.service.lms.CoursePlayerService;
import com.devlens.api.service.lms.DeveloperModulePdfService;
import com.devlens.api.service.lms.LmsGamificationService;
import com.devlens.api.skillgap.SkillGapAnalysis;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import com.devlens.api.skillgap.SkillGapService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CareerSuiteAndAcademySecurityTest {

    @Mock private ResumeRepository resumeRepository;
    @Mock private UserRepository userRepository;
    @Mock private RepositoryRepository repositoryRepository;
    @Mock private GroqClientService groqClientService;
    @Mock private GamificationService gamificationService;

    @Mock private RoadmapRepository roadmapRepository;
    @Mock private SkillGapAnalysisRepository skillGapRepository;

    @Mock private InterviewSessionRepository interviewSessionRepository;

    @Mock private CourseRepository courseRepository;
    @Mock private ModuleRepository moduleRepository;
    @Mock private UserProgressRepository userProgressRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private CertificateService certificateService;
    @Mock private LmsGamificationService lmsGamificationService;
    @Mock private CertificateRepository certificateRepository;
    @Mock private GamificationProfileRepository gamificationProfileRepository;

    @Test
    void resumeServiceCrossReferencesConnectedRepositoryLanguages() {
        ResumeService service = new ResumeService(
                resumeRepository, userRepository, repositoryRepository, groqClientService, new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@example.com").role(UserRole.USER).build();

        Repository javaRepo = Repository.builder().id(UUID.randomUUID()).language("Java").build();
        Repository tsRepo = Repository.builder().id(UUID.randomUUID()).language("TypeScript").build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of(javaRepo, tsRepo)));
        when(groqClientService.analyzeResume(anyString(), eq("Java, TypeScript")))
                .thenReturn("{\"atsScore\":84.0,\"suggestions\":[\"Quantify Spring Boot latency improvements\"]}");
        when(resumeRepository.save(any(Resume.class))).thenAnswer(inv -> inv.getArgument(0));

        // Upload plain text parsed via PDF/DOCX? Wait: validate content-type + Tika: pass simple TXT won't pass PDF/DOCX check; let's test helper via valid DOCX/PDF bytes or minimal PDF header? Wait: PDF minimal header works cleanly in Tika? Better: let's build minimal valid 1-page PDF using OpenPDF already on classpath!
        byte[] pdfBytes;
        try (var baos = new java.io.ByteArrayOutputStream()) {
            var doc = new com.lowagie.text.Document();
            com.lowagie.text.pdf.PdfWriter.getInstance(doc, baos);
            doc.open();
            doc.add(new com.lowagie.text.Paragraph("Senior Engineer skilled in Java, Spring Boot, PostgreSQL."));
            doc.close();
            pdfBytes = baos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }

        MockMultipartFile file = new MockMultipartFile("file", "resume.pdf", "application/pdf", pdfBytes);
        Resume saved = service.uploadAndParseResume(userId, file);

        assertEquals(84.0, saved.getAtsScore());
        assertEquals("Java, TypeScript", saved.getGithubLanguages());
        assertEquals(50.0, saved.getVerifiedSkillsMatch());
    }

    @Test
    void resumeServiceFallsBackToDeterministicHeuristicAndEnforces5MbLimit() {
        ResumeService service = new ResumeService(
                resumeRepository, userRepository, repositoryRepository, groqClientService, new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@example.com").role(UserRole.USER).build();

        byte[] largeBytes = new byte[(5 * 1024 * 1024) + 10];
        MockMultipartFile oversized = new MockMultipartFile("file", "big.pdf", "application/pdf", largeBytes);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        assertThrows(IllegalArgumentException.class, () -> service.uploadAndParseResume(userId, oversized));

        byte[] pdfBytes;
        try (var baos = new java.io.ByteArrayOutputStream()) {
            var doc = new com.lowagie.text.Document();
            com.lowagie.text.pdf.PdfWriter.getInstance(doc, baos);
            doc.open();
            doc.add(new com.lowagie.text.Paragraph("Experience Skills Projects Education GitHub reduced latency 40%"));
            doc.close();
            pdfBytes = baos.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }

        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 20)))
                .thenReturn(new PageImpl<>(List.of()));
        when(groqClientService.analyzeResume(anyString(), isNull())).thenThrow(new AiRateLimitException("429"));
        when(resumeRepository.save(any(Resume.class))).thenAnswer(inv -> inv.getArgument(0));

        MockMultipartFile validFile = new MockMultipartFile("file", "resume.pdf", "application/pdf", pdfBytes);
        Resume fallbackSaved = service.uploadAndParseResume(userId, validFile);
        assertTrue(fallbackSaved.getAtsScore() >= 70.0);
        assertNotNull(fallbackSaved.getSuggestions());
    }

    @Test
    void resumeControllerEnforcesDevProOnTailorAndReturns429OnRateLimit() {
        ResumeService mockResumeService = mock(ResumeService.class);
        ResumeController controller = new ResumeController(mockResumeService, userRepository);
        UUID freeUserId = UUID.randomUUID();
        User freeUser = User.builder().id(freeUserId).email("free@example.com").role(UserRole.USER).subscriptionPlan("FREE").build();
        UserPrincipal freePrincipal = mock(UserPrincipal.class);
        when(freePrincipal.getId()).thenReturn(freeUserId);
        when(userRepository.findById(freeUserId)).thenReturn(Optional.of(freeUser));

        var forbiddenRes = controller.tailorResume(null, "Java Backend", freePrincipal);
        assertEquals(403, forbiddenRes.getStatusCode().value());

        UUID proUserId = UUID.randomUUID();
        User proUser = User.builder().id(proUserId).email("pro@example.com").role(UserRole.USER).subscriptionPlan("DEV_PRO").build();
        UserPrincipal proPrincipal = mock(UserPrincipal.class);
        when(proPrincipal.getId()).thenReturn(proUserId);
        when(userRepository.findById(proUserId)).thenReturn(Optional.of(proUser));
        when(mockResumeService.tailorResume(proUserId, null, "Java Backend")).thenThrow(new AiRateLimitException("Rate limit"));

        var rateLimitRes = controller.tailorResume(null, "Java Backend", proPrincipal);
        assertEquals(429, rateLimitRes.getStatusCode().value());
    }

    @Test
    void roadmapMilestoneUpdatePersistsStatusAndRejectsOtherUsers() {
        RoadmapService service = new RoadmapService(
                roadmapRepository, skillGapRepository, resumeRepository, repositoryRepository,
                groqClientService, new DevTemplateCache(), new ObjectMapper(), gamificationService
        );
        UUID ownerId = UUID.randomUUID();
        UUID strangerId = UUID.randomUUID();
        UUID roadmapId = UUID.randomUUID();
        User owner = User.builder().id(ownerId).role(UserRole.USER).build();
        User stranger = User.builder().id(strangerId).role(UserRole.USER).build();

        Roadmap roadmap = Roadmap.builder()
                .id(roadmapId).user(owner).title("Go Backend")
                .roadmapData("{\"milestones\":[{\"title\":\"Go Routines\",\"description\":\"Concurrency\",\"estimatedTime\":\"1 week\",\"status\":\"pending\",\"resources\":[\"https://go.dev\"]}]}")
                .build();

        when(roadmapRepository.findById(roadmapId)).thenReturn(Optional.of(roadmap));
        when(roadmapRepository.save(any(Roadmap.class))).thenAnswer(inv -> inv.getArgument(0));

        assertThrows(AccessDeniedException.class,
                () -> service.updateMilestoneStatus(stranger, roadmapId, 0, "completed"));

        Roadmap updated = service.updateMilestoneStatus(owner, roadmapId, 0, "completed");
        assertTrue(updated.getRoadmapData().contains("\"status\":\"completed\""));
        verify(gamificationService, times(1)).awardPoints(owner, 5);

        String genericGap = new DevTemplateCache().getSkillGap("Rust Embedded");
        assertTrue(genericGap.contains("Rust Embedded"));
    }

    @Test
    void interviewEvaluationPersistsWithDeterministicFallbackOnRateLimit() {
        InterviewService service = new InterviewService(
                interviewSessionRepository, skillGapRepository, resumeRepository, repositoryRepository,
                groqClientService, new DevTemplateCache(), new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        UUID sessionId = UUID.randomUUID();
        User user = User.builder().id(userId).role(UserRole.USER).build();
        InterviewSession session = InterviewSession.builder()
                .id(sessionId).user(user).targetRole("Backend").sessionData("{\"questions\":[]}").build();

        InterviewEvaluationRequest.AnswerItem a1 = new InterviewEvaluationRequest.AnswerItem();
        a1.setQuestion("Explain ConcurrentHashMap");
        a1.setExpectedAnswer("ConcurrentHashMap provides thread-safe concurrent access using bucket locks and CAS.");
        a1.setUserAnswer("ConcurrentHashMap uses thread-safe bucket locks for concurrent threads.");

        InterviewEvaluationRequest req = new InterviewEvaluationRequest();
        req.setSessionId(sessionId);
        req.setAnswers(List.of(a1));

        when(groqClientService.evaluateInterviewAnswers(anyString())).thenThrow(new AiRateLimitException("429"));
        when(interviewSessionRepository.findById(sessionId)).thenReturn(Optional.of(session));

        InterviewEvaluationResponse res = service.evaluateInterview(user, req);

        assertTrue(res.getOverallScore() >= 35);
        assertTrue(res.isFallbackEvaluation());
        assertEquals(1, res.getFeedback().size());
        assertNotNull(session.getEvaluationData());
        assertTrue(session.getEvaluationData().contains("bucket locks"));
        verify(interviewSessionRepository).save(session);
        verify(gamificationService, times(1)).awardPoints(user, 30);

        // Re-submitting the same already-evaluated session must NOT award duplicate XP
        InterviewEvaluationResponse secondRes = service.evaluateInterview(user, req);
        assertEquals(res.getOverallScore(), secondRes.getOverallScore());
        verify(gamificationService, times(1)).awardPoints(user, 30);
    }

    @Test
    void coursePlayerEnforcesEnrollmentForNonAdminUsers() {
        CoursePlayerService playerService = new CoursePlayerService(
                courseRepository, moduleRepository, userProgressRepository, enrollmentRepository, userRepository, certificateService, lmsGamificationService
        );
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        User freeUser = User.builder().id(userId).role(UserRole.USER).build();

        when(userRepository.findById(userId)).thenReturn(Optional.of(freeUser));
        when(enrollmentRepository.findByUserIdAndCourseId(userId, courseId)).thenReturn(Optional.empty());

        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> playerService.getCoursePlayData(userId, courseId));
        assertTrue(ex.getMessage().contains("not enrolled"));
    }

    @Test
    void skillGapServiceUsesConnectedReposAndTagsTemplateFallback() {
        SkillGapService service = new SkillGapService(
                skillGapRepository, resumeRepository, repositoryRepository, groqClientService, new DevTemplateCache(), new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@example.com").role(UserRole.USER).build();

        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)).thenReturn(Optional.empty());
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of(Repository.builder().id(UUID.randomUUID()).language("JavaScript").build())));
        when(groqClientService.analyzeSkillGap(contains("JavaScript"), eq("Frontend React Engineer")))
                .thenReturn("{\"overallMatchPercentage\":72,\"matchedSkills\":[\"JavaScript\"],\"missingSkills\":[\"TypeScript\"],\"projectIdeas\":[],\"recommendations\":[\"Build TypeScript React app\"]}");
        when(skillGapRepository.save(any(SkillGapAnalysis.class))).thenAnswer(inv -> inv.getArgument(0));

        SkillGapAnalysis repoBased = service.analyzeSkillGap(user, "Frontend React Engineer");
        assertTrue(repoBased.getGapReport().contains("\"usedSource\":\"repositories\""));
        assertTrue(repoBased.getGapReport().contains("\"isTemplateFallback\":false"));
        verify(gamificationService).awardPoints(user, 10);

        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of()));
        SkillGapAnalysis templateBased = service.analyzeSkillGap(user, "Rust Engineer");
        assertTrue(templateBased.getGapReport().contains("\"isTemplateFallback\":true"));
        assertTrue(templateBased.getGapReport().contains("Rust Engineer"));
    }

    @Test
    void roadmapServiceValidatesTitleNormalizesMilestonesAndUsesResumeRepoFallback() {
        RoadmapService service = new RoadmapService(
                roadmapRepository, skillGapRepository, resumeRepository, repositoryRepository,
                groqClientService, new DevTemplateCache(), new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@example.com").role(UserRole.USER).build();

        assertThrows(IllegalArgumentException.class, () -> service.generateRoadmap(user, "   "));

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId))
                .thenReturn(Optional.of(Resume.builder().id(UUID.randomUUID()).parsedText("React, Vite, CSS").build()));
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of(Repository.builder().id(UUID.randomUUID()).language("TypeScript").build())));
        when(roadmapRepository.save(any(Roadmap.class))).thenAnswer(inv -> inv.getArgument(0));

        // Partial AI response wrapped in markdown fences without status/estimatedTime/resources gets normalized
        when(groqClientService.generateRoadmap(eq("Senior React Developer"), contains("TypeScript")))
                .thenReturn("```json\n{\"milestones\":[{\"title\":\"React Server Components\"}]}\n```");

        Roadmap aiRoadmap = service.generateRoadmap(user, "  Senior React Developer  ");
        assertEquals("Senior React Developer", aiRoadmap.getTitle());
        assertTrue(aiRoadmap.getRoadmapData().contains("\"status\":\"pending\""));
        assertTrue(aiRoadmap.getRoadmapData().contains("\"estimatedTime\":\"Flexible\""));
        assertTrue(aiRoadmap.getRoadmapData().contains("\"resources\":[]"));
        assertTrue(aiRoadmap.getRoadmapData().contains("\"isTemplateFallback\":false"));

        // Invalid AI JSON (empty milestones) triggers cached template fallback and sets isTemplateFallback=true
        when(groqClientService.generateRoadmap(eq("Go Backend Engineer"), contains("TypeScript")))
                .thenReturn("{\"milestones\":[]}");

        Roadmap fallbackRoadmap = service.generateRoadmap(user, "Go Backend Engineer");
        assertTrue(fallbackRoadmap.getRoadmapData().contains("\"isTemplateFallback\":true"));
        assertTrue(fallbackRoadmap.getRoadmapData().contains("\"status\":\"pending\""));
        verify(gamificationService, times(2)).awardPoints(user, 15);
    }

    @Test
    void interviewServiceGuardsBlankRoleEmptyAnswersAndNormalizesQuestions() {
        InterviewService service = new InterviewService(
                interviewSessionRepository, skillGapRepository, resumeRepository, repositoryRepository,
                groqClientService, new DevTemplateCache(), new ObjectMapper(), gamificationService
        );
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@example.com").role(UserRole.USER).build();

        InterviewSessionRequest blankReq = new InterviewSessionRequest();
        blankReq.setTargetRole("   ");
        assertThrows(IllegalArgumentException.class, () -> service.generateInterviewSession(user, blankReq));

        InterviewEvaluationRequest emptyAnswersReq = new InterviewEvaluationRequest();
        InterviewEvaluationRequest.AnswerItem blankAnswer = new InterviewEvaluationRequest.AnswerItem();
        blankAnswer.setQuestion("Q1");
        blankAnswer.setUserAnswer("   ");
        emptyAnswersReq.setAnswers(List.of(blankAnswer));
        assertThrows(IllegalArgumentException.class, () -> service.evaluateInterview(user, emptyAnswersReq));

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId))
                .thenReturn(Optional.of(Resume.builder().id(UUID.randomUUID()).parsedText("Spring Boot, PostgreSQL").build()));
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of(Repository.builder().id(UUID.randomUUID()).language("Java").build())));
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        // Curated role + personal context merges curated bank with AI personalized questions cleanly
        when(groqClientService.generatePersonalizedProjectQuestions(eq("Backend Java Engineer"), contains("Java"), eq(2)))
                .thenReturn("```json\n{\"questions\":[{\"question\":\"Explain JPA N+1 problem\",\"difficulty\":\"Expert\"}]}\n```");

        InterviewSessionRequest validReq = new InterviewSessionRequest();
        validReq.setTargetRole("  Backend Java Engineer  ");
        InterviewSession aiSession = service.generateInterviewSession(user, validReq);
        assertEquals("Backend Java Engineer", aiSession.getTargetRole());
        assertTrue(aiSession.getSessionData().contains("\"difficulty\":\"Medium\""));
        assertTrue(aiSession.getSessionData().contains("\"isTemplateFallback\":false"));
        assertTrue(aiSession.getSessionData().contains("Explain JPA N+1 problem"));

        // Custom unknown role whose AI returns empty questions triggers fallback & tags isTemplateFallback=true
        when(groqClientService.generateInterviewQuestions(eq("Rust Kernel Engineer"), contains("Java"), eq(10), eq("All Rounds")))
                .thenReturn("{\"questions\":[]}");
        InterviewSessionRequest fallbackReq = new InterviewSessionRequest();
        fallbackReq.setTargetRole("Rust Kernel Engineer");
        InterviewSession fallbackSession = service.generateInterviewSession(user, fallbackReq);
        assertTrue(fallbackSession.getSessionData().contains("\"isTemplateFallback\":true"));
    }

    @Test
    void academyPracticeSetCapstoneUrlsDualCertsAndPublicVerifyWorkEndToEnd() {
        CoursePlayerService playerService = new CoursePlayerService(
                courseRepository, moduleRepository, userProgressRepository, enrollmentRepository, userRepository, certificateService, lmsGamificationService
        );
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        UUID quizModId = UUID.randomUUID();
        UUID projectModId = UUID.randomUUID();
        User user = User.builder().id(userId).email("learner@example.com").firstName("Rupesh").lastName("Vishwakarma").role(UserRole.USER).build();
        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack Java Development");

        Module quizMod = new Module();
        quizMod.setId(quizModId);
        quizMod.setCourse(course);
        quizMod.setOrderIndex(1);
        quizMod.setType(ModuleType.MOCK_TEST);
        quizMod.setQuizData("{\"passingScore\":50,\"questions\":[{\"id\":\"q1\",\"question\":\"Q1\",\"options\":[\"A\",\"B\"],\"correctIndex\":0,\"explanation\":\"Because A\"}]}");

        Module projectMod = new Module();
        projectMod.setId(projectModId);
        projectMod.setCourse(course);
        projectMod.setOrderIndex(2);
        projectMod.setTitle("Banking Capstone Engine");
        projectMod.setType(ModuleType.PROJECT);

        UserProgress quizProgress = new UserProgress();
        quizProgress.setUser(user);
        quizProgress.setModule(quizMod);
        quizProgress.setStatus(ProgressStatus.IN_PROGRESS);

        when(userProgressRepository.findByUserIdAndModuleId(userId, quizModId)).thenReturn(Optional.of(quizProgress));
        when(moduleRepository.findByCourseIdAndOrderIndex(courseId, 2)).thenReturn(Optional.of(projectMod));
        when(userProgressRepository.findByUserIdAndModuleId(userId, projectModId)).thenReturn(Optional.empty());

        // Cannot bypass MOCK_TEST or PROJECT with markModuleComplete
        assertThrows(IllegalArgumentException.class, () -> playerService.markModuleComplete(userId, quizModId));

        PracticeSetSubmissionDto subDto = new PracticeSetSubmissionDto();
        subDto.setAnswers(java.util.Map.of("q1", 0));
        PracticeSetResultDto result = playerService.submitMockTest(userId, quizModId, subDto);
        assertTrue(result.isPassed());
        assertEquals(100, result.getScore());
        assertEquals(20, result.getXpAwarded());
        verify(lmsGamificationService).awardPoints(userId, 20);

        // Mandatory GitHub & Vercel URL checks on PROJECT module
        UserProgress projProgress = new UserProgress();
        projProgress.setUser(user);
        projProgress.setModule(projectMod);
        projProgress.setStatus(ProgressStatus.IN_PROGRESS);
        when(userProgressRepository.findByUserIdAndModuleId(userId, projectModId)).thenReturn(Optional.of(projProgress));
        assertThrows(IllegalArgumentException.class, () -> playerService.markModuleComplete(userId, projectModId));
        assertThrows(IllegalArgumentException.class, () -> playerService.submitProject(userId, projectModId, "https://github.com/u/repo", ""));
        assertThrows(IllegalArgumentException.class, () -> playerService.submitProject(userId, projectModId, "https://gitlab.com/u/repo", "https://app.vercel.app"));
        assertThrows(IllegalArgumentException.class, () -> playerService.submitProject(userId, projectModId, "https://github.com/u/repo", "http://localhost:3000"));

        playerService.submitProject(userId, projectModId, "https://github.com/u/repo", "https://my-banking.vercel.app");
        assertEquals(ProgressStatus.PENDING_REVIEW, projProgress.getStatus());

        // Real CertificateService issues BOTH Course Completion and Virtual Internship certificates after approval
        CertificateService realCertService = new CertificateService(certificateRepository, moduleRepository, userProgressRepository);
        projProgress.setStatus(ProgressStatus.COMPLETED);
        when(moduleRepository.findByCourseIdOrderByOrderIndexAsc(courseId)).thenReturn(List.of(quizMod, projectMod));
        when(userProgressRepository.findByUserIdAndModuleCourseId(userId, courseId)).thenReturn(List.of(quizProgress, projProgress));
        when(certificateRepository.findByUserIdAndCourseIdAndCertificateType(eq(userId), eq(courseId), any())).thenReturn(Optional.empty());

        realCertService.checkAndIssueCertificate(user, course);
        verify(certificateRepository, times(2)).save(any(Certificate.class));

        // Public verification endpoint omits email/PII cleanly
        UUID certId = UUID.randomUUID();
        Certificate issued = Certificate.builder()
                .id(certId)
                .user(user)
                .course(course)
                .certificateType(CertificateType.VIRTUAL_INTERNSHIP)
                .projectTitle("Banking Capstone Engine")
                .projectRepoUrl("https://github.com/u/repo")
                .projectDeployUrl("https://my-banking.vercel.app")
                .build();
        when(certificateRepository.findById(certId)).thenReturn(Optional.of(issued));
        CertificateController certController = new CertificateController(certificateRepository);
        var verifyResp = certController.verifyCertificatePublicly(certId);
        assertEquals(200, verifyResp.getStatusCode().value());
        assertEquals("Rupesh Vishwakarma", verifyResp.getBody().getRecipientName());
        assertEquals(CertificateType.VIRTUAL_INTERNSHIP, verifyResp.getBody().getCertificateType());
        assertEquals("https://my-banking.vercel.app", verifyResp.getBody().getProjectDeployUrl());
    }

    @Test
    void developerModulePdfRequiresActiveEnrollmentOrAdmin() {
        UUID userId = UUID.randomUUID();
        UUID adminId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        UUID moduleId = UUID.randomUUID();

        User student = new User();
        student.setId(userId);
        student.setEmail("student@preplens.dev");
        student.setRole(UserRole.USER);

        User admin = new User();
        admin.setId(adminId);
        admin.setEmail("admin@preplens.dev");
        admin.setRole(UserRole.ADMIN);

        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack Java Development");

        Module mod = new Module();
        mod.setId(moduleId);
        mod.setCourse(course);
        mod.setOrderIndex(1);
        mod.setTitle("Core Java 21 Foundations");
        mod.setTopicGroup("Topic 1: Core Java 21");
        mod.setType(ModuleType.VIDEO);
        mod.setTextContent("## Virtual Threads\nScale blocking I/O safely.");

        when(userRepository.findById(userId)).thenReturn(Optional.of(student));
        when(userRepository.findById(adminId)).thenReturn(Optional.of(admin));
        when(moduleRepository.findById(moduleId)).thenReturn(Optional.of(mod));
        when(enrollmentRepository.findByUserIdAndCourseId(userId, courseId)).thenReturn(Optional.empty());

        DeveloperModulePdfService pdfService = new DeveloperModulePdfService(
                moduleRepository, enrollmentRepository, userRepository);
        assertThrows(AccessDeniedException.class, () -> pdfService.generateModuleNotesPdf(userId, moduleId));

        CoursePlayerController controller = new CoursePlayerController(null, pdfService, courseRepository);
        var forbiddenResp = controller.downloadModuleNotesPdf(moduleId, UserPrincipal.create(student));
        assertEquals(403, forbiddenResp.getStatusCode().value());

        byte[] adminPdf = pdfService.generateModuleNotesPdf(adminId, moduleId);
        assertNotNull(adminPdf);
        assertTrue(adminPdf.length > 2000);
        assertEquals("%PDF-", new String(adminPdf, 0, 5, java.nio.charset.StandardCharsets.US_ASCII));
    }

    @Test
    void developerModulePdfRendersWatermarkedNotesWithMarkdownTablesCodeAndSubtopics() {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        UUID moduleId = UUID.randomUUID();

        User student = new User();
        student.setId(userId);
        student.setEmail("learner@preplens.dev");
        student.setRole(UserRole.USER);

        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack MERN Development");

        Enrollment activeEnrollment = new Enrollment();
        activeEnrollment.setUser(student);
        activeEnrollment.setCourse(course);
        activeEnrollment.setStatus(EnrollmentStatus.ACTIVE);

        Module mod = new Module();
        mod.setId(moduleId);
        mod.setCourse(course);
        mod.setOrderIndex(9);
        mod.setEstimatedMinutes(180);
        mod.setTitle("Real-time SaaS Collaboration Capstone");
        mod.setTopicGroup("Capstone Module: Production Architecture");
        mod.setType(ModuleType.PROJECT);
        mod.setSubtopicsJson("""
                [
                  {
                    "title": "WebSocket Presence Architecture",
                    "durationMinutes": 45,
                    "summary": "Build low-latency collaboration rooms with Redis Pub/Sub.",
                    "keyTakeaways": ["Handle reconnect backoff cleanly", "Broadcast optimistic cursor updates"]
                  }
                ]
                """);
        mod.setTextContent("""
                # Architectural Blueprint
                Production collaboration engines require deterministic event ordering.

                ### Event Latency Targets
                | Layer | Protocol | Target SLA |
                | --- | --- | --- |
                | Client Sync | WebSocket | < 35ms |
                | State Store | MongoDB + Redis | < 12ms |

                ```typescript
                export function verifyRoomToken(token: string): boolean {
                  return token.startsWith("pl_");
                }
                ```

                > Always validate workspace ownership server-side before broadcasting events.

                - Configure health checks for Vercel & Render.
                1. Push final code to GitHub repository.
                """);

        when(userRepository.findById(userId)).thenReturn(Optional.of(student));
        when(moduleRepository.findById(moduleId)).thenReturn(Optional.of(mod));
        when(enrollmentRepository.findByUserIdAndCourseId(userId, courseId)).thenReturn(Optional.of(activeEnrollment));

        DeveloperModulePdfService pdfService = new DeveloperModulePdfService(
                moduleRepository, enrollmentRepository, userRepository);
        CoursePlayerController controller = new CoursePlayerController(null, pdfService, courseRepository);

        var resp = controller.downloadModuleNotesPdf(moduleId, UserPrincipal.create(student));
        assertEquals(200, resp.getStatusCode().value());
        assertEquals(MediaType.APPLICATION_PDF, resp.getHeaders().getContentType());
        assertNotNull(resp.getBody());
        assertTrue(resp.getBody().length > 3000);
        assertEquals("%PDF-", new String(resp.getBody(), 0, 5, java.nio.charset.StandardCharsets.US_ASCII));
    }

    @Test
    void v510MigrationEnrichesAll28ModulesSafelyWithoutFlywayPlaceholders() throws Exception {
        var resource = new org.springframework.core.io.ClassPathResource("db/migration/V510__enrich_developer_module_master_notes.sql");
        assertTrue(resource.exists(), "V510 migration must exist on classpath");
        String sql = resource.getContentAsString(java.nio.charset.StandardCharsets.UTF_8);

        assertFalse(sql.contains("${"), "V510 must not contain unescaped Flyway ${...} placeholders");

        java.util.regex.Matcher tagMatcher = java.util.regex.Pattern.compile("\\$notes\\$").matcher(sql);
        int tagCount = 0;
        while (tagMatcher.find()) tagCount++;
        assertEquals(56, tagCount, "28 UPDATE statements must have 56 balanced $notes$ delimiters");

        java.util.regex.Matcher idMatcher = java.util.regex.Pattern.compile("WHERE id = '(b0000000-0000-0000-0000-[0-9]+)';").matcher(sql);
        java.util.Set<String> updatedIds = new java.util.HashSet<>();
        while (idMatcher.find()) updatedIds.add(idMatcher.group(1));
        assertEquals(28, updatedIds.size(), "All 28 Developer Academy lesson & capstone modules must be updated");

        // Extract first Master Notes body from V510 and verify DeveloperModulePdfService renders it cleanly
        int start = sql.indexOf("$notes$") + "$notes$".length();
        int end = sql.indexOf("$notes$", start);
        String javaModuleNotes = sql.substring(start, end).trim();

        UUID adminId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        UUID moduleId = UUID.fromString("b0000000-0000-0000-0000-000000000001");
        User admin = User.builder().id(adminId).email("admin@preplens.dev").role(UserRole.ADMIN).build();
        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack Java Development");
        Module mod = new Module();
        mod.setId(moduleId);
        mod.setCourse(course);
        mod.setOrderIndex(1);
        mod.setTitle("Core Java 21, OOP, Records & Virtual Threads");
        mod.setType(ModuleType.VIDEO);
        mod.setTextContent(javaModuleNotes);

        when(userRepository.findById(adminId)).thenReturn(Optional.of(admin));
        when(moduleRepository.findById(moduleId)).thenReturn(Optional.of(mod));

        DeveloperModulePdfService pdfService = new DeveloperModulePdfService(
                moduleRepository, enrollmentRepository, userRepository);
        byte[] pdfBytes = pdfService.generateModuleNotesPdf(adminId, moduleId);
        assertTrue(pdfBytes.length > 4000, "Rendered V510 Master Notes PDF should exceed 4KB");
        assertEquals("%PDF-", new String(pdfBytes, 0, 5, java.nio.charset.StandardCharsets.US_ASCII));
    }

    @Test
    void v511AndV512Add8VerifiedDeveloperTracksWithValidJsonAndZeroPlaceholders() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        for (String path : List.of(
                "db/migration/V511__seed_tier1_developer_courses.sql",
                "db/migration/V512__seed_tier2_developer_courses.sql")) {
            var resource = new org.springframework.core.io.ClassPathResource(path);
            assertTrue(resource.exists(), path + " must exist on classpath");
            String sql = resource.getContentAsString(java.nio.charset.StandardCharsets.UTF_8);

            assertFalse(sql.contains("${"), path + " must not contain Flyway placeholder syntax");

            int notesCount = 0;
            var notesMatcher = java.util.regex.Pattern.compile("\\$notes\\$").matcher(sql);
            while (notesMatcher.find()) notesCount++;
            assertTrue(notesCount >= 56 && notesCount % 2 == 0,
                    path + " should contain >= 28 balanced $notes$ Master Notes blocks, found tags: " + notesCount);

            var jsonMatcher = java.util.regex.Pattern.compile("\\$json\\$(.*?)\\$json\\$", java.util.regex.Pattern.DOTALL).matcher(sql);
            int jsonCount = 0;
            while (jsonMatcher.find()) {
                jsonCount++;
                String jsonText = jsonMatcher.group(1).trim();
                var tree = mapper.readTree(jsonText);
                assertTrue(tree.isArray() || tree.isObject(), path + " JSON block must parse cleanly");
            }
            assertEquals(36, jsonCount, path + " must contain 36 JSON blocks (28 subtopics + 8 quizData across 4 courses)");

            java.util.Set<String> courseIds = new java.util.HashSet<>();
            var cidMatcher = java.util.regex.Pattern.compile("'a0000000-0000-0000-0000-0000000000(0[5-9]|1[0-2])'").matcher(sql);
            while (cidMatcher.find()) courseIds.add(cidMatcher.group());
            assertEquals(4, courseIds.size(), path + " must seed 4 distinct tracks");
        }
    }

    @Test
    void academyLeaderboardRequiresEnrollmentAndOmitsRawEmailAndNegativeXp() {
        UUID outsiderId = UUID.randomUUID();
        UUID enrolledId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();

        User outsider = User.builder()
                .id(outsiderId)
                .email("outsider@example.com")
                .firstName("Out")
                .lastName("Sider")
                .role(UserRole.USER)
                .build();
        User enrolled = User.builder()
                .id(enrolledId)
                .email("secret-email@example.com")
                .firstName("Rupesh")
                .lastName("Vishwakarma")
                .role(UserRole.USER)
                .build();

        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack Java Development");

        Enrollment active = new Enrollment();
        active.setUser(enrolled);
        active.setCourse(course);
        active.setStatus(EnrollmentStatus.ACTIVE);

        GamificationProfile profile = new GamificationProfile();
        profile.setId(UUID.randomUUID());
        profile.setUser(enrolled);
        profile.setTotalPoints(10);
        profile.setFocusFails(0);

        when(userRepository.findById(outsiderId)).thenReturn(Optional.of(outsider));
        when(userRepository.findById(enrolledId)).thenReturn(Optional.of(enrolled));
        when(enrollmentRepository.findByUserId(outsiderId)).thenReturn(List.of());
        when(enrollmentRepository.findByUserIdAndCourseId(outsiderId, courseId)).thenReturn(Optional.empty());
        when(enrollmentRepository.findByUserIdAndCourseId(enrolledId, courseId)).thenReturn(Optional.of(active));
        when(gamificationProfileRepository.findTop50EnrolledLearnersByCourseId(courseId)).thenReturn(List.of(profile));
        when(gamificationProfileRepository.findByUserId(enrolledId)).thenReturn(Optional.of(profile));
        when(gamificationProfileRepository.save(any(GamificationProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        LmsGamificationService realService = new LmsGamificationService(
                gamificationProfileRepository, userRepository, enrollmentRepository);
        GamificationController controller = new GamificationController(realService);

        // Non-enrolled user cannot view Academy or course-specific leaderboard
        var globalDenied = controller.getLeaderboard(null, UserPrincipal.create(outsider));
        assertEquals(403, globalDenied.getStatusCode().value());

        var courseDenied = controller.getLeaderboard(courseId, UserPrincipal.create(outsider));
        assertEquals(403, courseDenied.getStatusCode().value());

        // Enrolled learner gets cohort rankings with safe displayName and zero raw email
        var okResp = controller.getLeaderboard(courseId, UserPrincipal.create(enrolled));
        assertEquals(200, okResp.getStatusCode().value());
        @SuppressWarnings("unchecked")
        List<java.util.Map<String, Object>> rows = (List<java.util.Map<String, Object>>) okResp.getBody();
        assertNotNull(rows);
        assertEquals(1, rows.size());
        assertEquals("Rupesh Vishwakarma", rows.get(0).get("displayName"));
        assertEquals(true, rows.get(0).get("isCurrentUser"));
        assertFalse(rows.get(0).containsKey("user"));

        // Focus-break penalty never drives totalPoints below zero
        GamificationProfile penalized = realService.applyFocusBreakPenalty(enrolledId);
        assertEquals(0, penalized.getTotalPoints());
        assertEquals(1, penalized.getFocusFails());
    }

    @Test
    void adminAndCourseProgressIncludeCourseXpAndSuiteXpBreakdownInCohortLeaderboard() {
        UUID adminId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        User admin = User.builder()
                .id(adminId)
                .email("admin@preplens.in")
                .firstName("Rupesh")
                .lastName("Vishwakarma")
                .role(UserRole.ADMIN)
                .points(55)
                .build();

        GamificationProfile adminProfile = new GamificationProfile();
        adminProfile.setId(UUID.randomUUID());
        adminProfile.setUser(admin);
        adminProfile.setTotalPoints(30);
        adminProfile.setFocusFails(0);

        when(userRepository.findById(adminId)).thenReturn(Optional.of(admin));
        when(gamificationProfileRepository.findTop50EnrolledLearnersByCourseId(courseId)).thenReturn(List.of());
        when(gamificationProfileRepository.findByUserId(adminId)).thenReturn(Optional.of(adminProfile));
        when(userProgressRepository.countCompletedModuleTypesByCourseGroupByUser(courseId)).thenReturn(List.of(
                new Object[]{adminId, ModuleType.LESSON, 1L},
                new Object[]{adminId, ModuleType.MOCK_TEST, 1L}
        ));

        LmsGamificationService realService = new LmsGamificationService(
                gamificationProfileRepository, userRepository, enrollmentRepository, userProgressRepository);
        GamificationController controller = new GamificationController(realService);

        var resp = controller.getLeaderboard(courseId, UserPrincipal.create(admin));
        assertEquals(200, resp.getStatusCode().value());
        @SuppressWarnings("unchecked")
        List<java.util.Map<String, Object>> rows = (List<java.util.Map<String, Object>>) resp.getBody();
        assertNotNull(rows);
        assertEquals(1, rows.size());
        assertEquals(30, rows.get(0).get("totalPoints"));
        assertEquals(30, rows.get(0).get("coursePoints"));
        assertEquals(55, rows.get(0).get("suitePoints"));
        assertEquals(85, rows.get(0).get("combinedPoints"));
        assertEquals(true, rows.get(0).get("isCurrentUser"));
    }
}
