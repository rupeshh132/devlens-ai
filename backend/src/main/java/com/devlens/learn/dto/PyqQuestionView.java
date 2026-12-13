package com.devlens.learn.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record PyqQuestionView(
        UUID id,
        UUID paperId,
        Integer questionNumber,
        String section,
        Integer marks,
        String topic,
        String questionText,
        String optionsJson,
        String correctOption,
        String modelAnswer,
        String stepMarkingJson,
        String examinerTip,
        String commonPitfall,
        LocalDateTime createdAt
) {}
