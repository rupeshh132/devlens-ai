package com.devlens.api.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "analysis_jobs")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class AnalysisJob {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "repository_id", nullable = false)
    private Repository repository;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AnalysisJobStatus status;

    @Column(nullable = false)
    private int progress;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @Column
    private Double score;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(name = "commit_sha", length = 64)
    private String commitSha;

    @Column(name = "total_files")
    private Integer totalFiles;

    @Column(name = "total_lines")
    private Long totalLines;

    @Column(name = "ai_tokens_used")
    @Builder.Default
    private Integer aiTokensUsed = 0;

    @Column(name = "analysis_mode", length = 32)
    private String analysisMode;

    @Column
    private Instant startedAt;

    @Column
    private Instant completedAt;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    private Instant updatedAt;
}
