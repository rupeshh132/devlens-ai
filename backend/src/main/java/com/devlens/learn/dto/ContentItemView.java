package com.devlens.learn.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.UUID;

public record ContentItemView(
        UUID id,
        UUID topicId,
        String type,
        String title,
        String contentUrl,
        String previewUrl,
        @JsonProperty("isFree") boolean isFree,
        Integer orderIndex,
        Integer durationSeconds,
        LocalDateTime createdAt,
        boolean locked,
        boolean requiresSignedUrl
) {}
