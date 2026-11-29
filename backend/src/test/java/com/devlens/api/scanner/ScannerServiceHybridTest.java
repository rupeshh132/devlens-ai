package com.devlens.api.scanner;

import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryProvider;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.Vulnerability;
import com.devlens.api.exception.AiRateLimitException;
import com.devlens.api.integration.git.GitCloneService;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.VulnerabilityRepository;
import com.devlens.api.rule.RuleCategory;
import com.devlens.api.rule.RuleResult;
import com.devlens.api.rule.RuleSeverity;
import com.devlens.api.service.GroqClientService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ScannerServiceHybridTest {

    @Mock
    private GroqClientService groqClientService;
    @Mock
    private AnalysisJobRepository jobRepository;
    @Mock
    private RepositoryRepository repositoryRepository;
    @Mock
    private VulnerabilityRepository vulnerabilityRepository;
    @Mock
    private GitCloneService gitCloneService;

    private ScannerService scannerService;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        scannerService = new ScannerService(
                new FileScanner(),
                groqClientService,
                new ObjectMapper(),
                jobRepository,
                repositoryRepository,
                vulnerabilityRepository,
                gitCloneService
        );
    }

    @Test
    void unchangedCommitShaUsesCachedReportWithZeroAiTokens() {
        UUID repoId = UUID.randomUUID();
        UUID prevJobId = UUID.randomUUID();
        UUID newJobId = UUID.randomUUID();
        String sha = "abc1234567890";

        Repository repo = Repository.builder().id(repoId).name("demo").provider(RepositoryProvider.GITHUB).build();
        AnalysisJob prevJob = AnalysisJob.builder()
                .id(prevJobId).repository(repo).status(AnalysisJobStatus.COMPLETED)
                .commitSha(sha).score(88.5).summary("Cached good summary")
                .totalFiles(14).totalLines(900L).completedAt(Instant.now().minusSeconds(60)).build();
        AnalysisJob newJob = AnalysisJob.builder()
                .id(newJobId).repository(repo).status(AnalysisJobStatus.IN_PROGRESS).build();

        Vulnerability cachedVuln = Vulnerability.builder()
                .id(UUID.randomUUID()).analysisJob(prevJob).filePath("src/Auth.java").lineNumber(12)
                .severity("HIGH").description("Missing CSRF token").suggestedFix("Enable CSRF").build();

        when(jobRepository.findById(newJobId)).thenReturn(Optional.of(newJob));
        when(jobRepository.findByRepositoryId(repoId)).thenReturn(List.of(prevJob, newJob));
        when(vulnerabilityRepository.findByAnalysisJobId(prevJobId)).thenReturn(List.of(cachedVuln));

        ScanResult res = scannerService.scanWorkspace(ScanContext.builder()
                .repositoryId(repoId).jobId(newJobId).commitSha(sha).workspacePath(tempDir).build());

        verifyNoInteractions(groqClientService);
        assertEquals("CACHED", newJob.getAnalysisMode());
        assertEquals(0, newJob.getAiTokensUsed());
        assertEquals(88.5, newJob.getScore());
        assertEquals(14, res.getTotalFiles());
        verify(vulnerabilityRepository, times(1)).save(any(Vulnerability.class));
    }

    @Test
    void fallsBackCleanlyToStaticAnalysisWhenAiHitsRateLimit() throws Exception {
        UUID repoId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        User freeUser = User.builder().id(UUID.randomUUID()).role(UserRole.USER).subscriptionPlan("FREE").build();
        Repository repo = Repository.builder().id(repoId).name("jankalyan").language("Unknown")
                .provider(RepositoryProvider.LOCAL).user(freeUser).build();
        AnalysisJob job = AnalysisJob.builder().id(jobId).repository(repo).status(AnalysisJobStatus.IN_PROGRESS).build();

        Files.createDirectories(tempDir.resolve("src"));
        Files.writeString(tempDir.resolve("src/AuthController.java"), "public class AuthController { String secret = \"1234\"; }");

        RuleResult ruleHit = RuleResult.builder()
                .ruleId("HARDCODED_SECRET").category(RuleCategory.SECURITY).severity(RuleSeverity.CRITICAL)
                .message("Potential hardcoded secret detected.").filePath("src/AuthController.java").lineNumber(1).build();

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(job));
        when(jobRepository.save(any(AnalysisJob.class))).thenAnswer(inv -> inv.getArgument(0));
        when(vulnerabilityRepository.save(any(Vulnerability.class))).thenAnswer(inv -> inv.getArgument(0));
        when(groqClientService.analyzeCodeWithUsage(anyString(), eq(false)))
                .thenThrow(new AiRateLimitException("429 Too Many Requests"));

        ScanResult res = scannerService.scanWorkspace(ScanContext.builder()
                .repositoryId(repoId).jobId(jobId).workspacePath(tempDir).staticFindings(List.of(ruleHit)).build());

        assertEquals(1, res.getTotalFiles());
        assertEquals("Java", repo.getLanguage());
        assertEquals("STATIC_FALLBACK", job.getAnalysisMode());
        assertEquals(0, job.getAiTokensUsed());
        assertEquals(90.0, job.getScore());
        assertTrue(job.getSummary().contains("Scanned 1 files"));
        verify(vulnerabilityRepository, times(1)).save(argThat(v ->
                "HIGH".equals(v.getSeverity()) && v.getDescription().contains("HARDCODED_SECRET")));
    }

    @Test
    void capsHotspotPromptDigestAndSavesHybridResults() throws Exception {
        UUID repoId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        User freeUser = User.builder().id(UUID.randomUUID()).role(UserRole.USER).subscriptionPlan("FREE").build();
        Repository repo = Repository.builder().id(repoId).name("big-repo").language("Java")
                .provider(RepositoryProvider.GITHUB).user(freeUser).build();
        AnalysisJob job = AnalysisJob.builder().id(jobId).repository(repo).status(AnalysisJobStatus.IN_PROGRESS).build();

        Files.createDirectories(tempDir.resolve("src/security"));
        Files.writeString(tempDir.resolve("src/security/JwtFilter.java"),
                "public class JwtFilter { public void check() {}\n" + "x".repeat(8000) + "\n}");
        Files.createDirectories(tempDir.resolve("node_modules/bad"));
        Files.writeString(tempDir.resolve("node_modules/bad/bundle.js"), "ignored");

        when(jobRepository.findById(jobId)).thenReturn(Optional.of(job));
        when(jobRepository.save(any(AnalysisJob.class))).thenAnswer(inv -> inv.getArgument(0));
        when(vulnerabilityRepository.save(any(Vulnerability.class))).thenAnswer(inv -> inv.getArgument(0));

        String aiJson = "{\"score\":80.0,\"summary\":\"Clean filter structure but tighten JWT expiry checks.\",\"vulnerabilities\":[{\"filePath\":\"src/security/JwtFilter.java\",\"lineNumber\":1,\"severity\":\"MEDIUM\",\"description\":\"Missing clock skew check\",\"suggestedFix\":\"Configure allowedClockSkewSeconds\"}]}";
        when(groqClientService.analyzeCodeWithUsage(anyString(), eq(false)))
                .thenReturn(GroqClientService.GroqCallResult.builder()
                        .content(aiJson).totalTokens(1250).build());

        scannerService.scanWorkspace(ScanContext.builder()
                .repositoryId(repoId).jobId(jobId).commitSha("deadbeef1234").workspacePath(tempDir).staticFindings(List.of()).build());

        ArgumentCaptor<String> digestCaptor = ArgumentCaptor.forClass(String.class);
        verify(groqClientService).analyzeCodeWithUsage(digestCaptor.capture(), eq(false));
        assertTrue(digestCaptor.getValue().length() <= 12000, "Digest must stay within compact token budget");
        assertFalse(digestCaptor.getValue().contains("bundle.js"), "node_modules must be ignored");
        assertEquals("HYBRID", job.getAnalysisMode());
        assertEquals(1250, job.getAiTokensUsed());
        assertEquals(85.4, job.getScore()); // 80.0 * 0.7 + 98.0 * 0.3 = 85.4
        verify(vulnerabilityRepository, times(1)).save(any(Vulnerability.class));
    }
}
