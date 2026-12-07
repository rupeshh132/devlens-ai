package com.devlens.api.service;

import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.analysis.AnalysisPipeline;
import com.devlens.api.analysis.AnalysisContext;
import com.devlens.api.analysis.AnalysisResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import com.devlens.api.dto.AnalysisProgressEvent;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobScheduler {

    private final AnalysisJobRepository jobRepository;
    private final AnalysisPipeline analysisPipeline;
    private final SseService sseService;
    private final com.devlens.api.service.GamificationService gamificationService;

    @Autowired(required = false)
    private PlatformTransactionManager transactionManager;
    
    // Track running jobs to support cancellation on THIS node
    private final ConcurrentHashMap<UUID, Thread> runningJobs = new ConcurrentHashMap<>();

    // Keep this method for manual/backward compatibility, but it no longer runs @Async.
    // Callers (like AnalysisJobService) will just return immediately, relying on the background poller to pick it up.
    public void executeJob(UUID jobId) {
        log.info("Job {} submitted to database queue (Status = QUEUED)", jobId);
    }

    public Optional<AnalysisJob> fetchNextPendingJob() {
        if (transactionManager != null) {
            TransactionTemplate tx = new TransactionTemplate(transactionManager);
            return tx.execute(status -> claimAndInitializeNextJob());
        }
        return claimAndInitializeNextJob();
    }

    private Optional<AnalysisJob> claimAndInitializeNextJob() {
        Optional<AnalysisJob> jobOpt = jobRepository.findNextPendingJob();
        jobOpt.ifPresent(job -> {
            if (job.getRepository() != null) {
                job.getRepository().getUrl();
                if (job.getRepository().getUser() != null) {
                    job.getRepository().getUser().getId();
                }
            }
            if (job.getStatus() != AnalysisJobStatus.CANCELLED) {
                job.setStatus(AnalysisJobStatus.IN_PROGRESS);
                job.setStartedAt(Instant.now());
                job.setProgress(0);
                jobRepository.save(job);
            }
        });
        return jobOpt;
    }

    // Poller checks every 5 seconds for a queued job
    @Scheduled(fixedDelay = 5000)
    public void processPendingJobs() {
        AnalysisJob job = fetchNextPendingJob().orElse(null);
        if (job == null) {
            return; // No jobs in queue
        }
        
        log.info("Poller picked up job: {}", job.getId());
        processJobSynchronously(job);
    }

    private void processJobSynchronously(AnalysisJob job) {
        UUID jobId = job.getId();
        
        if (job.getStatus() == AnalysisJobStatus.CANCELLED) {
            log.info("Job {} was cancelled before starting", jobId);
            return;
        }
        
        runningJobs.put(jobId, Thread.currentThread());

        try {
            AnalysisContext context = AnalysisContext.builder()
                    .job(job)
                    .repository(job.getRepository())
                    .build();

            AnalysisResult result = analysisPipeline.execute(context);

            // Reload fresh job with repository & user fetched so ScannerService (@Transactional) updates are preserved cleanly
            AnalysisJob fallbackJob = job;
            job = jobRepository.findWithRepositoryAndUserById(jobId)
                    .orElseGet(() -> jobRepository.findById(jobId).orElse(fallbackJob));

            if (result.isSuccessful()) {
                job.setStatus(AnalysisJobStatus.COMPLETED);
                job.setCompletedAt(Instant.now());
                job.setProgress(100);
                
                // Only calculate fallback score if not already set by ScannerService
                if (job.getScore() == null) {
                    int score = 100;
                    if (result.getFindings() != null) {
                        score = Math.max(25, 100 - (result.getFindings().size() * 5));
                    }
                    job.setScore((double) score);
                }
                
                if (job.getSummary() == null || job.getSummary().isBlank()) {
                    job.setSummary("Analysis completed successfully. Found " + 
                        (result.getFindings() != null ? result.getFindings().size() : 0) + " potential issues in your codebase.");
                }

                // Award points to the user who owns the repository
                if (job.getRepository() != null && job.getRepository().getUser() != null) {
                    gamificationService.awardPoints(job.getRepository().getUser(), 25);
                }
            } else {
                job.setStatus(AnalysisJobStatus.FAILED);
                job.setErrorMessage(result.getErrorMessage());
                job.setCompletedAt(Instant.now());
            }
            jobRepository.save(job);
            log.info("Finished job: {}", jobId);
            
            broadcastEvent(job, result.isSuccessful() ? "Analysis completed" : "Analysis failed");
            
        } catch (Exception e) {
            log.error("Job {} failed", jobId, e);
            job.setStatus(AnalysisJobStatus.FAILED);
            job.setErrorMessage(e.getMessage());
            job.setCompletedAt(Instant.now());
            jobRepository.save(job);
            
            broadcastEvent(job, "Analysis failed: " + e.getMessage());
        } finally {
            runningJobs.remove(jobId);
        }
    }

    private void handleCancellation(AnalysisJob job) {
        log.info("Job {} was cancelled during execution", job.getId());
        job.setStatus(AnalysisJobStatus.CANCELLED);
        job.setCompletedAt(Instant.now());
        jobRepository.save(job);
        
        broadcastEvent(job, "Analysis cancelled");
    }

    public void cancelRunningJob(UUID jobId) {
        Thread jobThread = runningJobs.get(jobId);
        if (jobThread != null) {
            log.info("Interrupting running thread for job {}", jobId);
            jobThread.interrupt();
        }
    }
    
    private void broadcastEvent(AnalysisJob job, String message) {
        AnalysisProgressEvent event = AnalysisProgressEvent.builder()
                .jobId(job.getId())
                .status(job.getStatus())
                .progress(job.getProgress())
                .message(message)
                .build();
        sseService.broadcast(job.getId(), "progress", event);
    }
}
