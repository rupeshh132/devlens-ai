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
        int academyPoints = profile.getTotalPoints() != null ? profile.getTotalPoints() : 0;
        int suitePoints = profile.getUser() != null && profile.getUser().getPoints() != null
                ? profile.getUser().getPoints()
                : 0;
        Map<String, Object> map = new HashMap<>();
        map.put("id", profile.getId());
        map.put("totalPoints", academyPoints);
        map.put("suitePoints", suitePoints);
        map.put("combinedPoints", academyPoints + suitePoints);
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
            boolean hasCourseScope = courseId != null && gamificationService.supportsCourseXpBreakdown();
            Map<UUID, Integer> courseXpMap = hasCourseScope
                    ? gamificationService.getCourseXpMap(courseId)
                    : Map.of();

            List<Map<String, Object>> payload = new ArrayList<>();
            for (GamificationProfile profile : profiles) {
                User owner = profile.getUser();
                UUID ownerId = owner != null ? owner.getId() : null;
                int academyPoints = profile.getTotalPoints() != null ? profile.getTotalPoints() : 0;
                int suitePoints = owner != null && owner.getPoints() != null ? owner.getPoints() : 0;
                int coursePoints = hasCourseScope && ownerId != null
                        ? courseXpMap.getOrDefault(ownerId, 0)
                        : academyPoints;
                int focusFails = profile.getFocusFails() != null ? profile.getFocusFails() : 0;

                Map<String, Object> row = new HashMap<>();
                row.put("id", profile.getId());
                row.put("displayName", toSafeDisplayName(owner));
                row.put("isCurrentUser", ownerId != null && userPrincipal.getId().equals(ownerId));
                row.put("totalPoints", academyPoints);
                row.put("coursePoints", coursePoints);
                row.put("suitePoints", suitePoints);
                row.put("combinedPoints", academyPoints + suitePoints);
                row.put("focusFails", focusFails);
                payload.add(row);
            }

            payload.sort((a, b) -> {
                int primaryA = hasCourseScope ? (Integer) a.get("coursePoints") : (Integer) a.get("totalPoints");
                int primaryB = hasCourseScope ? (Integer) b.get("coursePoints") : (Integer) b.get("totalPoints");
                int cmp = Integer.compare(primaryB, primaryA);
                if (cmp != 0) return cmp;
                int totalCmp = Integer.compare((Integer) b.get("totalPoints"), (Integer) a.get("totalPoints"));
                if (totalCmp != 0) return totalCmp;
                return Integer.compare((Integer) a.get("focusFails"), (Integer) b.get("focusFails"));
            });

            int rank = 1;
            for (Map<String, Object> row : payload) {
                row.put("rank", rank++);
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
