package com.devlens.learn.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class LearnAuthResponse {
    private String token;
    private String email;
    private String fullName;
    private String subscriptionPlan;
    @JsonProperty("isPaidUser")
    private boolean isPaidUser;
    private LocalDateTime subscribedUntil;
    private String examGoal;
}
