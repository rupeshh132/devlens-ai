package com.devlens.api.service;

import com.devlens.api.analysis.AnalysisPipeline;
import com.devlens.api.analysis.AnalysisResult;
import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.User;
import com.devlens.api.repository.AnalysisJobRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionStatus;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JobSchedulerTest {

    @Mock private AnalysisJobRepository jobRepository;
    @Mock private AnalysisPipeline analysisPipeline;
    @Mock private SseService sseService;
    @Mock private GamificationService gamificationService;
    @Mock private PlatformTransactionManager transactionManager;
    @Mock private TransactionStatus txStatus;

    @Test
    void processesPendingJobInsideProgrammaticTransactionWithoutLazyInitializationError() {
        JobScheduler scheduler = new JobScheduler(jobRepository, analysisPipeline, sseService, gamificationService);
        ReflectionTestUtils.setField(scheduler, "transactionManager", transactionManager);

        UUID jobId = UUID.randomUUID();
        User user = User.builder().id(UUID.randomUUID()).email("dev@preplens.in").build();
        Repository repo = Repository.builder().id(UUID.randomUUID()).url("https://github.com/org/app").user(user).build();
        AnalysisJob job = AnalysisJob.builder().id(jobId).status(AnalysisJobStatus.QUEUED).repository(repo).build();

        when(transactionManager.getTransaction(any())).thenReturn(txStatus);
        when(jobRepository.findNextPendingJob()).thenReturn(Optional.of(job));
        when(analysisPipeline.execute(any())).thenReturn(AnalysisResult.builder().successful(true).findings(List.of()).build());
        when(jobRepository.findWithRepositoryAndUserById(jobId)).thenReturn(Optional.of(job));

        scheduler.processPendingJobs();

        verify(transactionManager).getTransaction(any());
        verify(transactionManager).commit(txStatus);
        verify(gamificationService).awardPoints(user, 25);
        assertEquals(AnalysisJobStatus.COMPLETED, job.getStatus());
        assertEquals(100, job.getProgress());
    }
}
