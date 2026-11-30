package com.devlens.api.controller.lms;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.GamificationProfile;
import com.devlens.api.security.UserPrincipal;
import com.devlens.api.service.lms.LmsGamificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gamification")
@RequiredArgsConstructor
public class GamificationController {

    private final LmsGamificationService gamificationService;

    @PostMapping("/focus-break")
    public ResponseEntity<?> applyFocusBreakPenalty(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        GamificationProfile profile = gamificationService.applyFocusBreakPenalty(userPrincipal.getId());
        Map<String, Object> map = new HashMap<>();
        map.put("id", profile.getId());
        map.put("totalPoints", profile.getTotalPoints());
        map.put("focusFails", profile.getFocusFails());
        return ResponseEntity.ok(map);
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getMyProfile(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        GamificationProfile profile = gamificationService.getProfile(userPrincipal.getId());
        Map<String, Object> map = new HashMap<>();
        map.put("id", profile.getId());
        map.put("totalPoints", profile.getTotalPoints());
        map.put("focusFails", profile.getFocusFails());
        map.put("displayName", toSafeDisplayName(profile.getUser()));
        return ResponseEntity.ok(map);
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<?> getLeaderboard(
            @RequestParam(required = false) UUID courseId,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        if (userPrincipal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        try {
            List<GamificationProfile> profiles = gamificationService.getAcademyLeaderboard(userPrincipal.getId(), courseId);
            List<Map<String, Object>> payload = new ArrayList<>();
            int rank = 1;
            for (GamificationProfile profile : profiles) {
                Map<String, Object> row = new HashMap<>();
                row.put("id", profile.getId());
                row.put("rank", rank++);
                row.put("displayName", toSafeDisplayName(profile.getUser()));
                row.put("isCurrentUser", profile.getUser() != null && userPrincipal.getId().equals(profile.getUser().getId()));
                row.put("totalPoints", profile.getTotalPoints());
                row.put("focusFails", profile.getFocusFails());
                payload.add(row);
            }
            return ResponseEntity.ok(payload);
        } catch (AccessDeniedException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", ex.getMessage()));
        }
    }

    private static String toSafeDisplayName(User user) {
        if (user == null) return "Academy Developer";
        String first = user.getFirstName() != null ? user.getFirstName().trim() : "";
        String last = user.getLastName() != null ? user.getLastName().trim() : "";
        String full = (first + " " + last).trim();
        if (!full.isBlank()) return full;
        if (user.getEmail() != null && user.getEmail().contains("@")) {
            return user.getEmail().substring(0, user.getEmail().indexOf('@'));
        }
        return "Academy Developer";
    }
}
