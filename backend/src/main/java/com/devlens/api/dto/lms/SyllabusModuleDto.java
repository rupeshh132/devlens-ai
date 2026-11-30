package com.devlens.api.dto.lms;

import com.devlens.api.entity.lms.ModuleType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SyllabusModuleDto {
    private UUID id;
    private String title;
    private Integer orderIndex;
    private String topicGroup;
    private String subtopicsJson;
    private Integer estimatedMinutes;
    private ModuleType type;
}
