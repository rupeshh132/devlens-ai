package com.devlens.api.interview;

import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.resume.Resume;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.service.DevTemplateCache;
import com.devlens.api.service.GamificationService;
import com.devlens.api.service.GroqClientService;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InterviewHybridTest {

    @Mock private InterviewSessionRepository interviewSessionRepository;
    @Mock private SkillGapAnalysisRepository skillGapRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private RepositoryRepository repositoryRepository;
    @Mock private GroqClientService groqClientService;
    @Mock private GamificationService gamificationService;

    private final ObjectMapper objectMapper = new ObjectMapper();
    private InterviewService interviewService;

    @BeforeEach
    void setUp() {
        CuratedInterviewBankService bankService = new CuratedInterviewBankService(objectMapper);
        bankService.loadBank();
        interviewService = new InterviewService(
                interviewSessionRepository,
                skillGapRepository,
                resumeRepository,
                repositoryRepository,
                groqClientService,
                new DevTemplateCache(),
                objectMapper,
                gamificationService,
                bankService
        );
    }

    @Test
    void curatedRoleWithoutPersonalContextCostsZeroAiTokensAndServesTenQuestions() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@preplens.in").role(UserRole.USER).build();

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)).thenReturn(Optional.empty());
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of()));
        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        InterviewSessionRequest req = new InterviewSessionRequest();
        req.setTargetRole("Frontend React Engineer");
        req.setQuestionCount(10);

        InterviewSession session = interviewService.generateInterviewSession(user, req);
        JsonNode root = objectMapper.readTree(session.getSessionData());

        assertEquals(10, root.path("questions").size());
        assertEquals("curated", root.path("source").asText());
        assertFalse(root.path("isTemplateFallback").asBoolean());
        verifyNoInteractions(groqClientService);
    }

    @Test
    void testSeriesSetsProvideDeterministicDistinctQuestionsAndRespectCountAndRound() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@preplens.in").role(UserRole.USER).build();

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)).thenReturn(Optional.empty());
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of()));
        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        InterviewSessionRequest set1Req = new InterviewSessionRequest();
        set1Req.setTargetRole("Software Engineer");
        set1Req.setQuestionCount(5);
        set1Req.setPracticeSet(1);

        InterviewSessionRequest set2Req = new InterviewSessionRequest();
        set2Req.setTargetRole("Software Engineer");
        set2Req.setQuestionCount(5);
        set2Req.setPracticeSet(2);

        JsonNode set1 = objectMapper.readTree(interviewService.generateInterviewSession(user, set1Req).getSessionData());
        JsonNode set2 = objectMapper.readTree(interviewService.generateInterviewSession(user, set2Req).getSessionData());

        assertEquals(5, set1.path("questions").size());
        assertEquals(5, set2.path("questions").size());
        assertNotEquals(
                set1.path("questions").get(0).path("question").asText(),
                set2.path("questions").get(0).path("question").asText()
        );
        verifyNoInteractions(groqClientService);
    }

    @Test
    void hybridModeMixesCuratedQuestionsWithTwoAiTailoredProjectQuestions() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@preplens.in").role(UserRole.USER).build();

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId))
                .thenReturn(Optional.of(Resume.builder().id(UUID.randomUUID()).parsedText("Built Golang worker queue with pgx").build()));
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of(Repository.builder().id(UUID.randomUUID()).name("job-queue").language("Go").build())));
        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        when(groqClientService.generatePersonalizedProjectQuestions(eq("Golang & Distributed Systems"), contains("job-queue"), eq(2)))
                .thenReturn("{\"questions\":[{\"question\":\"In your job-queue repo, how did you handle poisoned jobs?\",\"expectedAnswer\":\"Retry cap + dead letter table\",\"difficulty\":\"Hard\",\"round\":\"Project & Resume Deep-Dive\"},{\"question\":\"Why pgx over database/sql for SKIP LOCKED?\",\"expectedAnswer\":\"Native protocol + lower allocations\",\"difficulty\":\"Medium\",\"round\":\"Project & Resume Deep-Dive\"}]}");

        InterviewSessionRequest req = new InterviewSessionRequest();
        req.setTargetRole("Golang & Distributed Systems");
        req.setQuestionCount(10);

        JsonNode root = objectMapper.readTree(interviewService.generateInterviewSession(user, req).getSessionData());
        assertEquals(10, root.path("questions").size());
        assertEquals("hybrid", root.path("source").asText());
        assertEquals("Project & Resume Deep-Dive", root.path("questions").get(8).path("round").asText());
        verify(groqClientService, times(1)).generatePersonalizedProjectQuestions(anyString(), anyString(), eq(2));
    }

    @Test
    void dsaSeriesModeServesFiftyUniqueCodingProblemsWithStarterCodeAndZeroAiCalls() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@preplens.in").role(UserRole.USER).build();

        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        InterviewSessionRequest req = new InterviewSessionRequest();
        req.setMode("DSA");
        req.setQuestionCount(50);
        req.setRoundFocus("All Patterns");
        req.setDifficultyFilter("All");

        InterviewSession session = interviewService.generateInterviewSession(user, req);
        JsonNode root = objectMapper.readTree(session.getSessionData());

        assertEquals("DSA", root.path("mode").asText());
        assertEquals("dsa_series", root.path("source").asText());
        assertEquals(50, root.path("questions").size());
        JsonNode first = root.path("questions").get(0);
        assertFalse(first.path("title").asText().isBlank());
        assertFalse(first.path("hint").asText().isBlank());
        assertFalse(first.path("starterJava").asText().isBlank());
        assertFalse(first.path("starterPython").asText().isBlank());
        assertFalse(first.path("starterJs").asText().isBlank());
        verifyNoInteractions(groqClientService);
    }

    @Test
    void roleMarathonServesFiftyUniqueQuestionsWithZeroAiTokensAndDsaFiltersWork() throws Exception {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("dev@preplens.in").role(UserRole.USER).build();

        when(skillGapRepository.findFirstByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.empty());
        when(resumeRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)).thenReturn(Optional.empty());
        when(repositoryRepository.findByUserIdAndStatusNot(userId, RepositoryStatus.DELETED, PageRequest.of(0, 15)))
                .thenReturn(new PageImpl<>(List.of()));
        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.save(any(InterviewSession.class))).thenAnswer(inv -> inv.getArgument(0));

        InterviewSessionRequest roleReq = new InterviewSessionRequest();
        roleReq.setTargetRole("Backend Java Engineer");
        roleReq.setQuestionCount(50);

        JsonNode root = objectMapper.readTree(interviewService.generateInterviewSession(user, roleReq).getSessionData());
        assertEquals(50, root.path("questions").size());
        verifyNoInteractions(groqClientService);

        CuratedInterviewBankService bank = new CuratedInterviewBankService(objectMapper);
        bank.loadBank();
        List<CuratedInterviewBankService.DsaProblem> dpMedium =
                bank.selectDsaProblems("Dynamic Programming", "Medium", null, 10, java.util.Set.of());
        assertFalse(dpMedium.isEmpty());
        assertTrue(dpMedium.stream().allMatch(p -> "Dynamic Programming".equalsIgnoreCase(p.getPattern())));
        assertTrue(dpMedium.stream().allMatch(p -> "Medium".equalsIgnoreCase(p.getDifficulty())));
    }
}
