package com.devlens.api.interview;

import lombok.Data;
import java.util.List;
import java.util.UUID;

@Data
public class InterviewEvaluationRequest {
    private UUID sessionId;
    private List<AnswerItem> answers;

    @Data
    public static class AnswerItem {
        private String question;
        private String expectedAnswer;
        private String userAnswer;
    }
}
