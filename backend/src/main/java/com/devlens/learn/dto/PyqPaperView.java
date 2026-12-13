package com.devlens.learn.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.UUID;

public record PyqPaperView(
        UUID id,
        String title,
        String targetClass,
        String subject,
        Integer year,
        String paperType,
        String paperCode,
        Integer totalMarks,
        Integer durationMins,
        String difficulty,
        @JsonProperty("free") boolean free,
        Integer totalQuestions,
        String generalInstructions,
        String pdfUrl,
        String solutionPdfUrl,
        String previewPdfUrl,
        String previewSolutionPdfUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        boolean locked
) {}
