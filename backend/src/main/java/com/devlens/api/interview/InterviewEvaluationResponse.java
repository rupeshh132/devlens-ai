package com.devlens.api.interview;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;
import java.util.List;

@Data
public class InterviewEvaluationResponse {
    private int overallScore;
    @JsonProperty("isFallbackEvaluation")
    private boolean isFallbackEvaluation;
    private List<FeedbackItem> feedback;

    @Data
    public static class FeedbackItem {
        private String question;
        private int score;
        private String feedback;
    }
}
