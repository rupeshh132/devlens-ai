package com.devlens.learn.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SyllabusTopicDurationDto {
    private String topicId;
    private Integer durationSeconds;
    private String source; // VIDEO, LESSON, NOTES_READ, NONE
}
