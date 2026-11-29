package com.devlens.api.service;

import com.devlens.api.dto.DashboardSummary;
import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.entity.AnalysisJobStatus;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final RepositoryRepository repositoryRepository;
    private final AnalysisJobRepository analysisJobRepository;

    @Transactional(readOnly = true)
    public DashboardSummary getSummary(UUID userId) {
        long totalRepositories = repositoryRepository.countByUserIdAndStatusNot(userId, RepositoryStatus.DELETED);

        long activeAnalyses = analysisJobRepository.countByRepositoryUserIdAndStatusIn(
                userId, List.of(AnalysisJobStatus.QUEUED, AnalysisJobStatus.IN_PROGRESS));
        long completedAnalyses = analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.COMPLETED);
        long failedAnalyses = analysisJobRepository.countByRepositoryUserIdAndStatus(userId, AnalysisJobStatus.FAILED);

        List<Repository> topRepositories = repositoryRepository.findTop5ByUserIdAndStatusNotOrderByCreatedAtDesc(userId, RepositoryStatus.DELETED);
        List<AnalysisJob> allActiveRepoJobs = analysisJobRepository.findByRepositoryUserIdAndRepositoryStatusNotOrderByCreatedAtDesc(
                userId, RepositoryStatus.DELETED);

        // Pick latest job per repository so repeated scans of one repo do not skew averages
        Map<UUID, AnalysisJob> latestJobByRepoId = new LinkedHashMap<>();
        for (AnalysisJob job : allActiveRepoJobs) {
            if (job.getRepository() != null && job.getRepository().getId() != null) {
                latestJobByRepoId.putIfAbsent(job.getRepository().getId(), job);
            }
        }

        List<Double> completedScores = latestJobByRepoId.values().stream()
                .filter(job -> job.getStatus() == AnalysisJobStatus.COMPLETED && job.getScore() != null)
                .map(AnalysisJob::getScore)
                .toList();

        Double averageScore = null;
        if (!completedScores.isEmpty()) {
            double avg = completedScores.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
            averageScore = Math.round(avg * 10.0) / 10.0;
        }

        List<AnalysisJob> recentJobs = allActiveRepoJobs.stream().limit(10).toList();

        return DashboardSummary.builder()
                .totalRepositories(totalRepositories)
                .activeAnalyses(activeAnalyses)
                .completedAnalyses(completedAnalyses)
                .failedAnalyses(failedAnalyses)
                .averageScore(averageScore)
                .generatedAt(Instant.now())
                .recentRepositories(topRepositories.stream()
                        .map(repo -> mapRepository(repo, latestJobByRepoId.get(repo.getId())))
                        .collect(Collectors.toList()))
                .recentAnalyses(recentJobs.stream().map(this::mapActivity).collect(Collectors.toList()))
                .build();
    }

    private DashboardSummary.RecentRepository mapRepository(Repository repo, AnalysisJob latestJob) {
        String status = "Pending";
        String lastAnalysisStr = "Never";
        Double score = null;

        if (latestJob != null) {
            if (latestJob.getStatus() == AnalysisJobStatus.IN_PROGRESS || latestJob.getStatus() == AnalysisJobStatus.QUEUED) {
                status = "Analyzing";
                lastAnalysisStr = latestJob.getStatus() == AnalysisJobStatus.QUEUED ? "Queued" : "In Progress";
            } else if (latestJob.getStatus() == AnalysisJobStatus.FAILED) {
                status = "Critical";
                score = 0.0;
                Instant refTime = latestJob.getCompletedAt() != null ? latestJob.getCompletedAt() : latestJob.getCreatedAt();
                lastAnalysisStr = formatTimeAgo(refTime, "Just now");
            } else if (latestJob.getStatus() == AnalysisJobStatus.CANCELLED) {
                status = "Warning";
                score = latestJob.getScore();
                Instant refTime = latestJob.getCompletedAt() != null ? latestJob.getCompletedAt() : latestJob.getCreatedAt();
                lastAnalysisStr = formatTimeAgo(refTime, "Just now");
            } else {
                score = latestJob.getScore();
                if (score == null) {
                    status = "Healthy";
                } else if (score >= 80.0) {
                    status = "Healthy";
                } else if (score >= 50.0) {
                    status = "Warning";
                } else {
                    status = "Critical";
                }
                Instant refTime = latestJob.getCompletedAt() != null ? latestJob.getCompletedAt() : latestJob.getCreatedAt();
                lastAnalysisStr = formatTimeAgo(refTime, "Just now");
            }
        }

        String language = (repo.getLanguage() != null && !repo.getLanguage().isBlank())
                ? repo.getLanguage()
                : "Not Detected";

        return DashboardSummary.RecentRepository.builder()
                .id(repo.getId())
                .name(repo.getName())
                .language(language)
                .lastAnalysis(lastAnalysisStr)
                .score(score)
                .status(status)
                .build();
    }

    private DashboardSummary.RecentAnalysis mapActivity(AnalysisJob job) {
        String repoName = job.getRepository() != null ? job.getRepository().getName() : "Repository";
        String type = "analysis_completed";
        String title = "Analysis Completed";
        String description = job.getScore() != null
                ? String.format("Analysis finished for %s (Score: %.0f/100)", repoName, job.getScore())
                : "Analysis finished for " + repoName;

        if (job.getStatus() == AnalysisJobStatus.FAILED) {
            type = "security_alert";
            title = "Analysis Failed";
            String err = job.getErrorMessage();
            if (err != null && !err.isBlank()) {
                String compactErr = err.length() > 110 ? err.substring(0, 107) + "..." : err;
                description = "Failed on " + repoName + ": " + compactErr;
            } else {
                description = "Failed to analyze " + repoName;
            }
        } else if (job.getStatus() == AnalysisJobStatus.IN_PROGRESS) {
            type = "analysis_started";
            title = "Analysis Started";
            description = "Started scanning " + repoName;
        } else if (job.getStatus() == AnalysisJobStatus.QUEUED) {
            type = "analysis_started";
            title = "Analysis Queued";
            description = "Queued scan for " + repoName;
        } else if (job.getStatus() == AnalysisJobStatus.CANCELLED) {
            type = "security_alert";
            title = "Analysis Cancelled";
            description = "Scan cancelled for " + repoName;
        }

        Instant refTime = job.getCompletedAt() != null ? job.getCompletedAt() : job.getCreatedAt();
        String timestamp = formatTimeAgo(refTime, "Just now");

        return DashboardSummary.RecentAnalysis.builder()
                .id(job.getId().toString())
                .type(type)
                .title(title)
                .description(description)
                .timestamp(timestamp)
                .repoName(repoName)
                .build();
    }

    private String formatTimeAgo(Instant timestamp, String fallback) {
        if (timestamp == null) return fallback;
        Duration diff = Duration.between(timestamp, Instant.now());
        long minutes = Math.max(0, diff.toMinutes());
        if (minutes < 1) return "Just now";
        if (minutes < 60) return minutes + (minutes == 1 ? " min ago" : " mins ago");
        long hours = diff.toHours();
        if (hours < 24) return hours + (hours == 1 ? " hour ago" : " hours ago");
        long days = diff.toDays();
        return days + (days == 1 ? " day ago" : " days ago");
    }
}
