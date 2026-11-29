package com.devlens.api.service;

import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.integration.github.GitHubService;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AnalysisJobServiceTest {

    @Mock private AnalysisJobRepository jobRepository;
    @Mock private RepositoryRepository repositoryRepository;
    @Mock private JobScheduler jobScheduler;
    @Mock private SseService sseService;
    @Mock private GitHubService gitHubService;

    @InjectMocks
    private AnalysisJobService analysisJobService;

    @Test
    void getJobsForRepositoryReturnsNewestFirstFromOrderedQuery() {
        UUID repoId = UUID.randomUUID();
        AnalysisJob newer = AnalysisJob.builder().id(UUID.randomUUID()).status(AnalysisJobStatus.COMPLETED)
                .createdAt(Instant.now()).build();
        AnalysisJob older = AnalysisJob.builder().id(UUID.randomUUID()).status(AnalysisJobStatus.FAILED)
                .createdAt(Instant.now().minusSeconds(3600)).build();

        when(jobRepository.findByRepositoryIdOrderByCreatedAtDesc(repoId)).thenReturn(List.of(newer, older));

        List<AnalysisJob> jobs = analysisJobService.getJobsForRepository(repoId);

        assertEquals(2, jobs.size());
        assertEquals(newer.getId(), jobs.get(0).getId());
        verify(jobRepository).findByRepositoryIdOrderByCreatedAtDesc(repoId);
        verify(jobRepository, never()).findByRepositoryId(any());
    }
}
