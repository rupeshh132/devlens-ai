package com.devlens.api.service;

import com.devlens.api.dto.DashboardSummary;
import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private RepositoryRepository repositoryRepository;

    @Mock
    private AnalysisJobRepository analysisJobRepository;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void failedOnlyRepoReturnsNullAverageRealLanguageAndDayTimestamp() {
        UUID userId = UUID.randomUUID();
        UUID repoId = UUID.randomUUID();

        Repository repo = Repository.builder()
                .id(repoId)
                .name("jankalyan")
                .language("TypeScript")
                .status(RepositoryStatus.ACTIVE)
                .build();

        Instant fiftyTwoDaysAgo = Instant.now().minus(52, ChronoUnit.DAYS);
        AnalysisJob failedJob = AnalysisJob.builder()
                .id(UUID.randomUUID())
                .repository(repo)
                .status(AnalysisJobStatus.FAILED)
                .progress(30)
                .errorMessage("AI rate limit reached")
                .createdAt(fiftyTwoDaysAgo)
                .completedAt(fiftyTwoDaysAgo)
                .build();

        when(repositoryRepository.countByUserIdAndStatusNot(userId, RepositoryStatus.DELETED)).thenReturn(1L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatusIn(userId, List.of(AnalysisJobStatus.QUEUED, AnalysisJobStatus.IN_PROGRESS))).thenReturn(0L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.COMPLETED)).thenReturn(0L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.FAILED)).thenReturn(1L);
        when(repositoryRepository.findTop5ByUserIdAndStatusNotOrderByCreatedAtDesc(userId, RepositoryStatus.DELETED)).thenReturn(List.of(repo));
        when(analysisJobRepository.findByRepositoryUserIdAndRepositoryStatusNotOrderByCreatedAtDesc(userId, RepositoryStatus.DELETED)).thenReturn(List.of(failedJob));

        DashboardSummary summary = dashboardService.getSummary(userId);

        assertNull(summary.getAverageScore(), "Average score should be null when there are no completed scored scans");
        assertEquals(1, summary.getRecentRepositories().size());
        DashboardSummary.RecentRepository recentRepo = summary.getRecentRepositories().get(0);
        assertEquals("TypeScript", recentRepo.getLanguage());
        assertEquals(0.0, recentRepo.getScore());
        assertEquals("Critical", recentRepo.getStatus());
        assertTrue(recentRepo.getLastAnalysis().endsWith("days ago"));

        DashboardSummary.RecentAnalysis recentActivity = summary.getRecentAnalyses().get(0);
        assertTrue(recentActivity.getTimestamp().endsWith("days ago"));
        assertTrue(recentActivity.getDescription().contains("AI rate limit reached"));
    }

    @Test
    void computesRealAverageAcrossCompletedReposAndMarksUnscannedAsPending() {
        UUID userId = UUID.randomUUID();

        Repository repo1 = Repository.builder().id(UUID.randomUUID()).name("api").language("Java").status(RepositoryStatus.ACTIVE).build();
        Repository repo2 = Repository.builder().id(UUID.randomUUID()).name("web").language("TypeScript").status(RepositoryStatus.ACTIVE).build();
        Repository repo3 = Repository.builder().id(UUID.randomUUID()).name("new-repo").status(RepositoryStatus.ACTIVE).build();

        Instant twoHoursAgo = Instant.now().minus(2, ChronoUnit.HOURS);
        AnalysisJob job1 = AnalysisJob.builder()
                .id(UUID.randomUUID()).repository(repo1).status(AnalysisJobStatus.COMPLETED)
                .score(82.0).createdAt(twoHoursAgo).completedAt(twoHoursAgo).build();
        AnalysisJob job2 = AnalysisJob.builder()
                .id(UUID.randomUUID()).repository(repo2).status(AnalysisJobStatus.COMPLETED)
                .score(64.0).createdAt(twoHoursAgo).completedAt(twoHoursAgo).build();

        when(repositoryRepository.countByUserIdAndStatusNot(userId, RepositoryStatus.DELETED)).thenReturn(3L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatusIn(userId, List.of(AnalysisJobStatus.QUEUED, AnalysisJobStatus.IN_PROGRESS))).thenReturn(0L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.COMPLETED)).thenReturn(2L);
        when(analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.FAILED)).thenReturn(0L);
        when(repositoryRepository.findTop5ByUserIdAndStatusNotOrderByCreatedAtDesc(userId, RepositoryStatus.DELETED))
                .thenReturn(List.of(repo1, repo2, repo3));
        when(analysisJobRepository.findByRepositoryUserIdAndRepositoryStatusNotOrderByCreatedAtDesc(userId, RepositoryStatus.DELETED))
                .thenReturn(List.of(job1, job2));

        DashboardSummary summary = dashboardService.getSummary(userId);

        assertEquals(73.0, summary.getAverageScore());
        assertEquals("Healthy", summary.getRecentRepositories().get(0).getStatus());
        assertEquals("Warning", summary.getRecentRepositories().get(1).getStatus());
        assertEquals("Pending", summary.getRecentRepositories().get(2).getStatus());
        assertNull(summary.getRecentRepositories().get(2).getScore());
        assertEquals("Not Detected", summary.getRecentRepositories().get(2).getLanguage());
    }
}
