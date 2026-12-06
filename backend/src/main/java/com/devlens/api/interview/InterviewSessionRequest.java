package com.devlens.api.interview;

import lombok.Data;

@Data
public class InterviewSessionRequest {
    private String targetRole;
    private Integer questionCount;
    private String roundFocus;
    private Integer practiceSet;
    private Boolean includeAiTailored;
    private String mode; // "ROLE" (default) or "DSA"
    private String difficultyFilter; // "All", "Easy", "Medium", "Hard"
}
