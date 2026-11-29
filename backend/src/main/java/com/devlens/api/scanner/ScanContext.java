package com.devlens.api.scanner;

import com.devlens.api.rule.RuleResult;
import lombok.Builder;
import lombok.Data;

import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ScanContext {
    private UUID repositoryId;
    private Path workspacePath;
    private UUID jobId;
    private String commitSha;
    private List<RuleResult> staticFindings;
}
