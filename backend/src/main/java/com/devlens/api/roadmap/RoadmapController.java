package com.devlens.api.roadmap;

import com.devlens.api.common.ApiResponse;
import com.devlens.api.entity.User;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.security.UserPrincipal;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/roadmaps")
@RequiredArgsConstructor
public class RoadmapController {

    private final RoadmapService roadmapService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<ApiResponse<Roadmap>> generateRoadmap(
            @RequestBody RoadmapRequest request,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        if (request == null || request.getTitle() == null || request.getTitle().isBlank()) {
            throw new IllegalArgumentException("Roadmap title or target role is required.");
        }

        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Roadmap roadmap = roadmapService.generateRoadmap(user, request.getTitle().trim());
        return ResponseEntity.ok(ApiResponse.success(roadmap, "Roadmap generated successfully"));
    }

    @GetMapping("/latest")
    public ResponseEntity<ApiResponse<Roadmap>> getLatestRoadmap(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
                
        Roadmap roadmap = roadmapService.getLatestRoadmap(user);
        return ResponseEntity.ok(ApiResponse.success(roadmap, "Latest roadmap retrieved"));
    }

    @PatchMapping("/{roadmapId}/milestones/{index}")
    public ResponseEntity<ApiResponse<Roadmap>> updateMilestoneStatus(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable java.util.UUID roadmapId,
            @PathVariable int index,
            @RequestBody MilestoneStatusRequest request) {

        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Roadmap updated = roadmapService.updateMilestoneStatus(user, roadmapId, index, request.getStatus());
        return ResponseEntity.ok(ApiResponse.success(updated, "Milestone status updated"));
    }
}

@Data
class RoadmapRequest {
    private String title;
}

@Data
class MilestoneStatusRequest {
    private String status;
}
