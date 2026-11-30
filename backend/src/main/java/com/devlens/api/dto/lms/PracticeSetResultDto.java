package com.devlens.api.dto.lms;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PracticeSetResultDto {
    private int score;
    private int passingScore;
    private boolean passed;
    private int correctCount;
    private int totalQuestions;
    private int xpAwarded;
    private boolean nextModuleUnlocked;
    private List<QuestionResult> results;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuestionResult {
        private String id;
        private String question;
        private Integer selectedIndex;
        private int correctIndex;
        private boolean correct;
        private String explanation;
    }
}
