package com.devlens.api.repository.lms;

import com.devlens.api.entity.lms.GamificationProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GamificationProfileRepository extends JpaRepository<GamificationProfile, UUID> {
    Optional<GamificationProfile> findByUserId(UUID userId);

    List<GamificationProfile> findTop50ByOrderByTotalPointsDesc();

    @Query("""
        SELECT gp FROM GamificationProfile gp
        JOIN FETCH gp.user u
        WHERE gp.totalPoints > 0
           OR EXISTS (
                SELECT 1 FROM Enrollment e
                WHERE e.user.id = u.id
                  AND e.status = com.devlens.api.entity.lms.EnrollmentStatus.ACTIVE
           )
           OR EXISTS (
                SELECT 1 FROM UserProgress up
                WHERE up.user.id = u.id
           )
        ORDER BY gp.totalPoints DESC, gp.focusFails ASC
    """)
    List<GamificationProfile> findTop50ActiveAcademyLearners();

    @Query("""
        SELECT gp FROM GamificationProfile gp
        JOIN FETCH gp.user u
        WHERE EXISTS (
            SELECT 1 FROM Enrollment e
            WHERE e.user.id = u.id
              AND e.course.id = :courseId
              AND e.status = com.devlens.api.entity.lms.EnrollmentStatus.ACTIVE
        )
           OR EXISTS (
            SELECT 1 FROM UserProgress up
            WHERE up.user.id = u.id
              AND up.module.course.id = :courseId
        )
        ORDER BY gp.totalPoints DESC, gp.focusFails ASC
    """)
    List<GamificationProfile> findTop50EnrolledLearnersByCourseId(@Param("courseId") UUID courseId);
}
