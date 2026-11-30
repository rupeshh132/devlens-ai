package com.devlens.api.dto.lms;

import lombok.Data;

import java.util.Map;

@Data
public class PracticeSetSubmissionDto {
    private Map<String, Integer> answers;
}
