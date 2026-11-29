package com.devlens.api.dto;

import com.devlens.api.entity.AnalysisJobStatus;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class AnalysisResponse {
    private UUID id;
    private UUID repositoryId;
    private String repositoryName;
    private String branch;
    private AnalysisJobStatus status;
    private int progress;
    private Double score;
    private String summary;
    private String commitSha;
    private Integer totalFiles;
    private Long totalLines;
    private Integer aiTokensUsed;
    private String analysisMode;
    private String errorMessage;
    private Instant startedAt;
    private Instant completedAt;
    private Instant createdAt;
    private Instant updatedAt;
}
