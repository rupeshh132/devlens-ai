package com.devlens.learn.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class DailyChallengeXpRequest {
    @Size(max = 64)
    private String questionId;
    @Size(max = 120)
    private String subject;
    @Size(max = 500)
    private String questionTitle;
    private boolean isCorrect;
    @Size(max = 64)
    private String selectedOption;
}
