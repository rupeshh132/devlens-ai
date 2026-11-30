package com.devlens.api.controller.lms;

import com.devlens.api.dto.lms.CoursePlayDto;
import com.devlens.api.dto.lms.PracticeSetResultDto;
import com.devlens.api.dto.lms.PracticeSetSubmissionDto;
import com.devlens.api.dto.lms.SyllabusModuleDto;
import com.devlens.api.security.UserPrincipal;
import com.devlens.api.service.lms.CoursePlayerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/courses")
@RequiredArgsConstructor
public class CoursePlayerController {

    private final CoursePlayerService coursePlayerService;
    private final com.devlens.api.repository.lms.CourseRepository courseRepository;

    @GetMapping
    public ResponseEntity<List<com.devlens.api.entity.lms.Course>> getAllCourses() {
        return ResponseEntity.ok(courseRepository.findAll());
    }

    @GetMapping("/enrollments/my")
    public ResponseEntity<List<UUID>> getMyEnrolledCourseIds(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(coursePlayerService.getMyEnrolledCourseIds(userPrincipal.getId()));
    }

    @GetMapping("/{courseId}/syllabus")
    public ResponseEntity<List<SyllabusModuleDto>> getCourseSyllabus(@PathVariable UUID courseId) {
        return ResponseEntity.ok(coursePlayerService.getCourseSyllabus(courseId));
    }

    @GetMapping("/{courseId}/play")
    public ResponseEntity<CoursePlayDto> getCoursePlayData(
            @PathVariable UUID courseId,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        try {
            CoursePlayDto data = coursePlayerService.getCoursePlayData(userPrincipal.getId(), courseId);
            return ResponseEntity.ok(data);
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).build();
        }
    }

    @PostMapping("/modules/{moduleId}/submit")
    public ResponseEntity<?> submitProject(
            @PathVariable UUID moduleId,
            @RequestBody com.devlens.api.dto.lms.ProjectSubmissionDto dto,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(coursePlayerService.submitProject(
                userPrincipal.getId(), 
                moduleId, 
                dto != null ? dto.getProjectRepoUrl() : null, 
                dto != null ? dto.getProjectDeployUrl() : null
        ));
    }

    @PostMapping("/modules/{moduleId}/mock-test")
    public ResponseEntity<PracticeSetResultDto> submitMockTest(
            @PathVariable UUID moduleId,
            @RequestBody PracticeSetSubmissionDto dto,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(coursePlayerService.submitMockTest(userPrincipal.getId(), moduleId, dto));
    }

    @PostMapping("/modules/{moduleId}/complete")
    public ResponseEntity<?> markModuleComplete(
            @PathVariable UUID moduleId,
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(coursePlayerService.markModuleComplete(userPrincipal.getId(), moduleId));
    }
}
