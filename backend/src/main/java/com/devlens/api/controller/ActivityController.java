package com.devlens.api.controller;

import com.devlens.api.common.ApiResponse;
import com.devlens.api.dto.ActivityDto;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.security.UserPrincipal;
import com.devlens.api.service.ActivityService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/user/activities")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ActivityDto>>> getRecentActivities(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        if (userPrincipal == null) {
            throw new ResourceNotFoundException("Authenticated user not found");
        }
        User user = userRepository.findByIdAndStatusNot(userPrincipal.getId(), UserStatus.DELETED)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        List<ActivityDto> activities = activityService.getRecentActivities(user);
        return ResponseEntity.ok(ApiResponse.success(activities, "Recent activities retrieved successfully"));
    }
}
