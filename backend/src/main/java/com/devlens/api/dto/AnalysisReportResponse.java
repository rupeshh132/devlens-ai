package com.devlens.api.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
@Builder
public class AnalysisReportResponse {
    private UUID jobId;
    private UUID repositoryId;
    private String repositoryName;
    private String branch;
    private com.devlens.api.entity.AnalysisJobStatus status;
    private String errorMessage;
    private Double score;
    private String summary;
    private String commitSha;
    private Integer totalFiles;
    private Long totalLines;
    private Integer aiTokensUsed;
    private String analysisMode;
    private List<VulnerabilityDto> vulnerabilities;

    @Data
    @Builder
    public static class VulnerabilityDto {
        private UUID id;
        private String filePath;
        private Integer lineNumber;
        private String severity;
        private String description;
        private String suggestedFix;
    }
}
