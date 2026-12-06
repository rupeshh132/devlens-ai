package com.devlens.api.service;

import com.devlens.api.dto.ActivityDto;
import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Certificate;
import com.devlens.api.entity.lms.CertificateType;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.Enrollment;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.interview.InterviewSessionRepository;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.lms.CertificateRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.resume.ResumeRepository;
import com.devlens.api.roadmap.RoadmapRepository;
import com.devlens.api.skillgap.SkillGapAnalysisRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ActivityServiceTest {

    @Mock private ResumeRepository resumeRepository;
    @Mock private SkillGapAnalysisRepository skillGapAnalysisRepository;
    @Mock private InterviewSessionRepository interviewSessionRepository;
    @Mock private RoadmapRepository roadmapRepository;
    @Mock private AnalysisJobRepository analysisJobRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private CertificateRepository certificateRepository;

    private ActivityService activityService;

    @BeforeEach
    void setUp() {
        activityService = new ActivityService(
                resumeRepository,
                skillGapAnalysisRepository,
                interviewSessionRepository,
                roadmapRepository,
                analysisJobRepository,
                enrollmentRepository,
                certificateRepository
        );
    }

    @Test
    void getRecentActivitiesIncludesCourseEnrollmentsAndEarnedCertificates() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("dev@preplens.in");

        Course course = new Course();
        course.setId(UUID.randomUUID());
        course.setTitle("Master in Golang, gRPC & High-Concurrency Microservices");

        Enrollment enrollment = new Enrollment();
        enrollment.setId(UUID.randomUUID());
        enrollment.setUser(user);
        enrollment.setCourse(course);
        enrollment.setStatus(EnrollmentStatus.ACTIVE);
        enrollment.setEnrolledAt(ZonedDateTime.now().minusHours(2));

        Certificate cert = Certificate.builder()
                .id(UUID.randomUUID())
                .user(user)
                .course(course)
                .certificateType(CertificateType.VIRTUAL_INTERNSHIP)
                .issuedAt(LocalDateTime.now().minusMinutes(10))
                .build();

        when(resumeRepository.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of());
        when(skillGapAnalysisRepository.findByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(interviewSessionRepository.findAllByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(roadmapRepository.findByUserOrderByCreatedAtDesc(user)).thenReturn(List.of());
        when(analysisJobRepository.findTop10ByRepositoryUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of());
        when(enrollmentRepository.findTop5ByUserIdOrderByEnrolledAtDesc(userId)).thenReturn(List.of(enrollment));
        when(certificateRepository.findByUserId(userId)).thenReturn(List.of(cert));

        List<ActivityDto> result = activityService.getRecentActivities(user);

        assertEquals(2, result.size());
        assertEquals("certificate", result.get(0).getType());
        assertTrue(result.get(0).getTitle().contains("Virtual Internship Earned"));
        assertEquals("course", result.get(1).getType());
        assertTrue(result.get(1).getTitle().contains("Master in Golang"));
    }
}
