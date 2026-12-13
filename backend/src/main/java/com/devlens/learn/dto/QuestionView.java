package com.devlens.learn.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record QuestionView(
        UUID id,
        UUID topicId,
        String questionText,
        String optionsJson,
        String correctAnswer,
        String questionType,
        String subject,
        String chapter,
        Integer marks,
        BigDecimal negativeMarks,
        String partialMarkingRule,
        BigDecimal toleranceMin,
        BigDecimal toleranceMax,
        String syllabusTag,
        String modelAnswer,
        String markingSchemeJson,
        String casePassage,
        UUID parentCaseId,
        String explanation,
        String difficulty,
        String sourceYear,
        @JsonProperty("verified") boolean verified,
        LocalDateTime createdAt,
        boolean locked
) {}
