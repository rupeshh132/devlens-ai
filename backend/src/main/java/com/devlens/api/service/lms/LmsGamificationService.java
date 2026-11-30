package com.devlens.api.service.lms;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.entity.lms.GamificationProfile;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.lms.GamificationProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LmsGamificationService {

    private final GamificationProfileRepository gamificationProfileRepository;
    private final UserRepository userRepository;
    private final EnrollmentRepository enrollmentRepository;

    @Transactional
    public GamificationProfile applyFocusBreakPenalty(UUID userId) {
        GamificationProfile profile = gamificationProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    GamificationProfile newProfile = new GamificationProfile();
                    newProfile.setUser(userRepository.findById(userId).orElseThrow());
                    newProfile.setTotalPoints(0);
                    newProfile.setFocusFails(0);
                    return newProfile;
                });

        profile.setTotalPoints(Math.max(0, profile.getTotalPoints() - 20));
        profile.setFocusFails(profile.getFocusFails() + 1);

        return gamificationProfileRepository.save(profile);
    }

    public GamificationProfile getProfile(UUID userId) {
        return gamificationProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    GamificationProfile newProfile = new GamificationProfile();
                    newProfile.setUser(userRepository.findById(userId).orElseThrow());
                    newProfile.setTotalPoints(0);
                    newProfile.setFocusFails(0);
                    return gamificationProfileRepository.save(newProfile);
                });
    }

    @Transactional
    public GamificationProfile awardPoints(UUID userId, int points) {
        GamificationProfile profile = getProfile(userId);
        profile.setTotalPoints(Math.max(0, profile.getTotalPoints() + points));
        return gamificationProfileRepository.save(profile);
    }

    @Transactional(readOnly = true)
    public List<GamificationProfile> getAcademyLeaderboard(UUID requesterId, UUID courseId) {
        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new AccessDeniedException("Authentication required to view Academy leaderboard."));
        boolean isAdmin = requester.getRole() != null && "ADMIN".equals(requester.getRole().name());

        if (!isAdmin) {
            if (courseId != null) {
                boolean enrolledInCourse = enrollmentRepository.findByUserIdAndCourseId(requesterId, courseId)
                        .map(e -> e.getStatus() == EnrollmentStatus.ACTIVE)
                        .orElse(false);
                if (!enrolledInCourse) {
                    throw new AccessDeniedException("Purchase and enroll in this course to view its Cohort Leaderboard.");
                }
            } else {
                boolean hasAnyEnrollment = enrollmentRepository.findByUserId(requesterId).stream()
                        .anyMatch(e -> e.getStatus() == EnrollmentStatus.ACTIVE);
                if (!hasAnyEnrollment) {
                    throw new AccessDeniedException("Enroll in any Developer Academy course to unlock the Academy Leaderboard.");
                }
            }
        }

        List<GamificationProfile> results = courseId != null
                ? gamificationProfileRepository.findTop50EnrolledLearnersByCourseId(courseId)
                : gamificationProfileRepository.findTop50ActiveAcademyLearners();
        return results.size() > 50 ? results.subList(0, 50) : results;
    }

    public List<GamificationProfile> getLeaderboard() {
        return gamificationProfileRepository.findTop50ActiveAcademyLearners().stream().limit(50).toList();
    }
}
