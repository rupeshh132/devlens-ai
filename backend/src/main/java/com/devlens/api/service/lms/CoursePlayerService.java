package com.devlens.api.service.lms;

import com.devlens.api.config.CacheConfig;
import com.devlens.api.dto.lms.CoursePlayDto;
import com.devlens.api.dto.lms.PracticeSetResultDto;
import com.devlens.api.dto.lms.PracticeSetSubmissionDto;
import com.devlens.api.dto.lms.SyllabusModuleDto;
import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.Enrollment;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.entity.lms.Module;
import com.devlens.api.entity.lms.ModuleType;
import com.devlens.api.entity.lms.ProgressStatus;
import com.devlens.api.entity.lms.UserProgress;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.lms.ModuleRepository;
import com.devlens.api.repository.lms.UserProgressRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CoursePlayerService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final CourseRepository courseRepository;
    private final ModuleRepository moduleRepository;
    private final UserProgressRepository userProgressRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final CertificateService certificateService;
    private final LmsGamificationService gamificationService;

    @Cacheable(cacheNames = CacheConfig.DEV_COURSES, unless = "#result == null")
    @Transactional(readOnly = true)
    public List<Course> getAllCourses() {
        return courseRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<UUID> getMyEnrolledCourseIds(UUID userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user != null && user.getRole() != null && "ADMIN".equals(user.getRole().name())) {
            return courseRepository.findAll().stream()
                    .map(Course::getId)
                    .collect(Collectors.toList());
        }
        return enrollmentRepository.findByUserId(userId).stream()
                .filter(e -> e.getStatus() == EnrollmentStatus.ACTIVE && e.getCourse() != null && e.getCourse().getId() != null)
                .map(e -> e.getCourse().getId())
                .distinct()
                .collect(Collectors.toList());
    }

    @Cacheable(cacheNames = CacheConfig.DEV_COURSE_SYLLABUS, key = "#courseId", unless = "#result == null")
    @Transactional(readOnly = true)
    public List<SyllabusModuleDto> getCourseSyllabus(UUID courseId) {
        courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        return moduleRepository.findByCourseIdOrderByOrderIndexAsc(courseId).stream()
                .map(m -> SyllabusModuleDto.builder()
                        .id(m.getId())
                        .title(m.getTitle())
                        .orderIndex(m.getOrderIndex())
                        .topicGroup(m.getTopicGroup())
                        .subtopicsJson(m.getSubtopicsJson())
                        .estimatedMinutes(m.getEstimatedMinutes())
                        .type(m.getType())
                        .build())
                .collect(Collectors.toList());
    }

    public CoursePlayDto getCoursePlayData(UUID userId, UUID courseId) {
        User user = userRepository.findById(userId).orElseThrow();
        boolean isAdmin = user.getRole() != null && "ADMIN".equals(user.getRole().name());

        // 1. Check enrollment (Bypass for ADMIN)
        if (!isAdmin) {
            Enrollment enrollment = enrollmentRepository.findByUserIdAndCourseId(userId, courseId)
                    .orElseThrow(() -> new IllegalStateException("User is not enrolled in this course"));

            if (enrollment.getStatus() != EnrollmentStatus.ACTIVE) {
                throw new IllegalStateException("Enrollment is not active");
            }
        }

        // 2. Get Course
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));

        // Ensure learner/admin has an initialized Academy GamificationProfile for cohort leaderboard tracking
        gamificationService.getProfile(userId);

        // 3. Get Modules (sorted)
        List<Module> allModules = moduleRepository.findByCourseIdOrderByOrderIndexAsc(courseId);

        // 4. Get User Progress for these modules
        List<UserProgress> userProgresses = new ArrayList<>(userProgressRepository.findByUserIdAndModuleCourseId(userId, courseId));

        // Initialize progress for the very first module if none exists
        if (userProgresses.isEmpty() && !allModules.isEmpty()) {
            Module firstModule = allModules.get(0);
            UserProgress up = new UserProgress();
            up.setUser(user);
            up.setModule(firstModule);
            up.setStatus(ProgressStatus.IN_PROGRESS);
            userProgressRepository.save(up);
            userProgresses.add(up);
        } else if (!userProgresses.isEmpty() && !allModules.isEmpty()) {
            // Auto-heal: If the user has completed their last unlocked module, but new modules were added, unlock next.
            UserProgress lastProgress = userProgresses.stream()
                    .filter(up -> up.getModule() != null && up.getModule().getOrderIndex() != null)
                    .max((a, b) -> a.getModule().getOrderIndex().compareTo(b.getModule().getOrderIndex()))
                    .orElse(null);

            if (lastProgress != null && lastProgress.getStatus() == ProgressStatus.COMPLETED) {
                Optional<Module> nextModuleOpt = allModules.stream()
                        .filter(m -> m.getOrderIndex() > lastProgress.getModule().getOrderIndex())
                        .findFirst();

                if (nextModuleOpt.isPresent()) {
                    Module nextModule = nextModuleOpt.get();
                    UserProgress np = new UserProgress();
                    np.setUser(user);
                    np.setModule(nextModule);
                    np.setStatus(ProgressStatus.IN_PROGRESS);
                    userProgressRepository.save(np);
                    userProgresses.add(np);
                }
            }
        }

        CoursePlayDto dto = new CoursePlayDto();
        dto.setCourse(course);
        dto.setModules(allModules);
        dto.setUserProgress(userProgresses);

        return dto;
    }

    @Transactional
    public UserProgress submitProject(UUID userId, UUID moduleId, String repoUrl, String deployUrl) {
        UserProgress progress = userProgressRepository.findByUserIdAndModuleId(userId, moduleId)
                .orElseThrow(() -> new IllegalArgumentException("This project module is locked or not assigned yet."));

        Module module = progress.getModule();
        if (module == null || module.getType() != ModuleType.PROJECT) {
            throw new IllegalArgumentException("Project submission is only allowed on Capstone Project modules.");
        }
        if (progress.getStatus() == ProgressStatus.COMPLETED) {
            throw new IllegalArgumentException("Capstone project is already approved and completed.");
        }
        if (progress.getStatus() == ProgressStatus.PENDING_REVIEW) {
            throw new IllegalArgumentException("Capstone project is already under admin review.");
        }

        String cleanRepoUrl = validatePublicUrl(repoUrl, true,
                "Please provide a valid public GitHub repository URL (e.g., https://github.com/username/project).");
        String cleanDeployUrl = validatePublicUrl(deployUrl, false,
                "Please provide a valid live deployment URL (e.g., https://your-app.vercel.app).");

        progress.setProjectRepoUrl(cleanRepoUrl);
        progress.setProjectDeployUrl(cleanDeployUrl);
        progress.setRejectionReason(null);
        progress.setStatus(ProgressStatus.PENDING_REVIEW);

        return userProgressRepository.save(progress);
    }

    @Transactional
    public PracticeSetResultDto submitMockTest(UUID userId, UUID moduleId, PracticeSetSubmissionDto submission) {
        UserProgress progress = userProgressRepository.findByUserIdAndModuleId(userId, moduleId)
                .orElseThrow(() -> new IllegalArgumentException("Practice set module is locked. Complete previous modules first."));

        Module module = progress.getModule();
        if (module == null || module.getType() != ModuleType.MOCK_TEST) {
            throw new IllegalArgumentException("Selected module is not a practice set / mock test.");
        }
        if (module.getQuizData() == null || module.getQuizData().isBlank()) {
            throw new IllegalArgumentException("Practice set questions are not configured for this module.");
        }

        JsonNode quizRoot;
        try {
            quizRoot = OBJECT_MAPPER.readTree(module.getQuizData());
        } catch (Exception e) {
            throw new IllegalStateException("Invalid practice set quiz payload", e);
        }

        JsonNode questionsNode = quizRoot.path("questions");
        if (!questionsNode.isArray() || questionsNode.isEmpty()) {
            throw new IllegalArgumentException("Practice set contains no questions.");
        }

        int passingScore = quizRoot.path("passingScore").asInt(60);
        Map<String, Integer> answers = submission != null && submission.getAnswers() != null
                ? submission.getAnswers()
                : Map.of();

        int correctCount = 0;
        List<PracticeSetResultDto.QuestionResult> resultItems = new ArrayList<>();

        for (int i = 0; i < questionsNode.size(); i++) {
            JsonNode q = questionsNode.get(i);
            String qId = q.path("id").asText("q" + (i + 1));
            String qText = q.path("question").asText("");
            int correctIdx = q.path("correctIndex").asInt(-1);
            String explanation = q.path("explanation").asText("");

            Integer selectedIdx = answers.containsKey(qId)
                    ? answers.get(qId)
                    : answers.get(String.valueOf(i));

            boolean isCorrect = selectedIdx != null && selectedIdx == correctIdx;
            if (isCorrect) {
                correctCount++;
            }

            resultItems.add(PracticeSetResultDto.QuestionResult.builder()
                    .id(qId)
                    .question(qText)
                    .selectedIndex(selectedIdx)
                    .correctIndex(correctIdx)
                    .correct(isCorrect)
                    .explanation(explanation)
                    .build());
        }

        int total = questionsNode.size();
        int score = Math.round((correctCount * 100.0f) / total);
        boolean passed = score >= passingScore;

        Integer previousScore = progress.getMockTestScore();
        progress.setMockTestScore(previousScore != null ? Math.max(previousScore, score) : score);

        int xpAwarded = 0;
        boolean nextUnlocked = false;
        boolean alreadyCompleted = progress.getStatus() == ProgressStatus.COMPLETED;

        if (passed && !alreadyCompleted) {
            progress.setStatus(ProgressStatus.COMPLETED);
            gamificationService.awardPoints(userId, 20);
            xpAwarded = 20;
            nextUnlocked = unlockNextModule(progress.getUser(), module);
            userProgressRepository.save(progress);
            certificateService.checkAndIssueCertificate(progress.getUser(), module.getCourse());
        } else {
            userProgressRepository.save(progress);
        }

        return PracticeSetResultDto.builder()
                .score(score)
                .passingScore(passingScore)
                .passed(passed)
                .correctCount(correctCount)
                .totalQuestions(total)
                .xpAwarded(xpAwarded)
                .nextModuleUnlocked(nextUnlocked)
                .results(resultItems)
                .build();
    }

    @Transactional
    public UserProgress markModuleComplete(UUID userId, UUID moduleId) {
        UserProgress progress = userProgressRepository.findByUserIdAndModuleId(userId, moduleId)
                .orElseThrow(() -> new IllegalArgumentException("Progress not found for this module"));

        Module currentModule = progress.getModule();
        if (currentModule != null && currentModule.getType() == ModuleType.PROJECT) {
            throw new IllegalArgumentException("Capstone project modules must be submitted with GitHub & Vercel links and approved by Admin.");
        }
        if (currentModule != null && currentModule.getType() == ModuleType.MOCK_TEST) {
            throw new IllegalArgumentException("Complete the practice set quiz to finish this module.");
        }

        if (progress.getStatus() == ProgressStatus.COMPLETED) {
            return progress;
        }

        progress.setStatus(ProgressStatus.COMPLETED);
        userProgressRepository.save(progress);

        // Award 10 points for completing a lesson/video
        gamificationService.awardPoints(userId, 10);

        unlockNextModule(progress.getUser(), currentModule);

        // Check if fully completed
        certificateService.checkAndIssueCertificate(progress.getUser(), currentModule.getCourse());

        return progress;
    }

    private boolean unlockNextModule(User user, Module currentModule) {
        if (currentModule == null || currentModule.getCourse() == null) {
            return false;
        }
        UUID courseId = currentModule.getCourse().getId();
        Optional<Module> nextModuleOpt = moduleRepository.findByCourseIdAndOrderIndex(
                courseId, currentModule.getOrderIndex() + 1);
        if (nextModuleOpt.isEmpty()) {
            nextModuleOpt = moduleRepository.findByCourseIdOrderByOrderIndexAsc(courseId).stream()
                    .filter(m -> m.getOrderIndex() != null && m.getOrderIndex() > currentModule.getOrderIndex())
                    .findFirst();
        }

        if (nextModuleOpt.isEmpty()) {
            return false;
        }

        Module nextModule = nextModuleOpt.get();
        UserProgress nextProgress = userProgressRepository
                .findByUserIdAndModuleId(user.getId(), nextModule.getId())
                .orElseGet(() -> {
                    UserProgress np = new UserProgress();
                    np.setUser(user);
                    np.setModule(nextModule);
                    return np;
                });
        if (nextProgress.getStatus() == null) {
            nextProgress.setStatus(ProgressStatus.IN_PROGRESS);
            userProgressRepository.save(nextProgress);
            return true;
        }
        return false;
    }

    private String validatePublicUrl(String rawUrl, boolean requireGithubHost, String errorMessage) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw new IllegalArgumentException(errorMessage);
        }
        String trimmed = rawUrl.trim();
        try {
            URI uri = URI.create(trimmed);
            String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
            String host = uri.getHost() != null ? uri.getHost().toLowerCase(Locale.ROOT) : "";
            if ((!"https".equals(scheme) && !"http".equals(scheme)) || host.isBlank()) {
                throw new IllegalArgumentException(errorMessage);
            }
            if ("localhost".equals(host) || "127.0.0.1".equals(host) || host.endsWith(".local")) {
                throw new IllegalArgumentException("Localhost URLs are not accepted. Please provide a public URL.");
            }
            if (requireGithubHost) {
                boolean isGithub = "github.com".equals(host) || host.endsWith(".github.com");
                String path = uri.getPath() != null ? uri.getPath().replaceAll("^/+|/+$", "") : "";
                if (!isGithub || !path.contains("/")) {
                    throw new IllegalArgumentException(errorMessage);
                }
            }
            return trimmed;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException(errorMessage);
        }
    }
}
