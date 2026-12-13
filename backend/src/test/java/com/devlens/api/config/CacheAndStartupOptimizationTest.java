package com.devlens.api.config;

import com.devlens.api.dto.lms.CourseRequestDto;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CertificateRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.lms.GamificationProfileRepository;
import com.devlens.api.repository.lms.ModuleRepository;
import com.devlens.api.repository.lms.UserProgressRepository;
import com.devlens.api.service.MailService;
import com.devlens.api.service.lms.AdminLmsService;
import com.devlens.api.service.lms.CertificateService;
import com.devlens.api.service.lms.CoursePlayerService;
import com.devlens.api.service.lms.LmsGamificationService;
import com.devlens.api.service.storage.StorageService;
import com.devlens.learn.config.XpSyncRunner;
import com.devlens.learn.dto.AdminExamDto;
import com.devlens.learn.entity.LearnExamType;
import com.devlens.learn.repository.LearnChapterRepository;
import com.devlens.learn.repository.LearnContentItemRepository;
import com.devlens.learn.repository.LearnContentRatingRepository;
import com.devlens.learn.repository.LearnExamTypeRepository;
import com.devlens.learn.repository.LearnPyqPaperRepository;
import com.devlens.learn.repository.LearnPyqQuestionRepository;
import com.devlens.learn.repository.LearnQuestionRepository;
import com.devlens.learn.repository.LearnSubjectRepository;
import com.devlens.learn.repository.LearnTopicRepository;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.repository.LearnXpLogRepository;
import com.devlens.learn.service.AdminCurriculumService;
import com.devlens.learn.service.LearnContentService;
import com.devlens.learn.service.LearnPyqService;
import com.devlens.learn.service.PdfWatermarkSanitizerService;
import com.devlens.learn.service.VideoDurationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.cache.CacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringJUnitConfig(classes = {CacheConfig.class, CacheAndStartupOptimizationTest.TestBeans.class})
class CacheAndStartupOptimizationTest {

    @Configuration
    static class TestBeans {
        @Bean LearnExamTypeRepository examTypeRepository() { return mock(LearnExamTypeRepository.class); }
        @Bean LearnSubjectRepository subjectRepository() { return mock(LearnSubjectRepository.class); }
        @Bean LearnChapterRepository chapterRepository() { return mock(LearnChapterRepository.class); }
        @Bean LearnTopicRepository topicRepository() { return mock(LearnTopicRepository.class); }
        @Bean LearnContentItemRepository contentItemRepository() { return mock(LearnContentItemRepository.class); }
        @Bean LearnQuestionRepository questionRepository() { return mock(LearnQuestionRepository.class); }
        @Bean LearnContentRatingRepository contentRatingRepository() { return mock(LearnContentRatingRepository.class); }
        @Bean VideoDurationService videoDurationService() { return mock(VideoDurationService.class); }
        @Bean com.devlens.learn.service.StorageUrlResolver storageUrlResolver() { return mock(com.devlens.learn.service.StorageUrlResolver.class); }

        @Bean
        LearnContentService learnContentService(
                LearnExamTypeRepository examRepo,
                LearnSubjectRepository subjectRepo,
                LearnChapterRepository chapterRepo,
                LearnTopicRepository topicRepo,
                LearnContentItemRepository itemRepo,
                LearnQuestionRepository questionRepo,
                LearnContentRatingRepository ratingRepo,
                VideoDurationService durationService,
                com.devlens.learn.service.StorageUrlResolver storageUrlResolver
        ) {
            return new LearnContentService(
                    examRepo, subjectRepo, chapterRepo, topicRepo, itemRepo, questionRepo, ratingRepo, durationService, storageUrlResolver
            );
        }

        @Bean
        AdminCurriculumService adminCurriculumService(
                LearnExamTypeRepository examRepo,
                LearnSubjectRepository subjectRepo,
                LearnChapterRepository chapterRepo,
                LearnTopicRepository topicRepo
        ) {
            return new AdminCurriculumService(examRepo, subjectRepo, chapterRepo, topicRepo);
        }

        @Bean CourseRepository courseRepository() { return mock(CourseRepository.class); }
        @Bean ModuleRepository moduleRepository() { return mock(ModuleRepository.class); }
        @Bean UserProgressRepository userProgressRepository() { return mock(UserProgressRepository.class); }
        @Bean EnrollmentRepository enrollmentRepository() { return mock(EnrollmentRepository.class); }
        @Bean UserRepository userRepository() { return mock(UserRepository.class); }
        @Bean CertificateService certificateService() { return mock(CertificateService.class); }
        @Bean LmsGamificationService lmsGamificationService() { return mock(LmsGamificationService.class); }
        @Bean GamificationProfileRepository gamificationProfileRepository() { return mock(GamificationProfileRepository.class); }
        @Bean MailService mailService() { return mock(MailService.class); }
        @Bean CertificateRepository certificateRepository() { return mock(CertificateRepository.class); }

        @Bean
        CoursePlayerService coursePlayerService(
                CourseRepository courseRepo,
                ModuleRepository moduleRepo,
                UserProgressRepository progressRepo,
                EnrollmentRepository enrollmentRepo,
                UserRepository userRepo,
                CertificateService certService,
                LmsGamificationService gamificationService
        ) {
            return new CoursePlayerService(
                    courseRepo, moduleRepo, progressRepo, enrollmentRepo, userRepo, certService, gamificationService
            );
        }

        @Bean
        AdminLmsService adminLmsService(
                CourseRepository courseRepo,
                ModuleRepository moduleRepo,
                UserProgressRepository progressRepo,
                GamificationProfileRepository profileRepo,
                CertificateService certService,
                MailService mailService,
                EnrollmentRepository enrollmentRepo,
                CertificateRepository certRepo,
                UserRepository userRepo
        ) {
            return new AdminLmsService(
                    courseRepo, moduleRepo, progressRepo, profileRepo, certService, mailService, enrollmentRepo, certRepo, userRepo
            );
        }
    }

    @Autowired private CacheManager cacheManager;
    @Autowired private LearnContentService learnContentService;
    @Autowired private AdminCurriculumService adminCurriculumService;
    @Autowired private LearnExamTypeRepository examTypeRepository;
    @Autowired private CoursePlayerService coursePlayerService;
    @Autowired private AdminLmsService adminLmsService;
    @Autowired private CourseRepository courseRepository;

    @Test
    void registersAllExpectedBoundedCaffeineCaches() {
        List<String> expected = List.of(
                CacheConfig.LEARN_EXAMS,
                CacheConfig.LEARN_SUBJECTS,
                CacheConfig.LEARN_EXAM_INDEX,
                CacheConfig.LEARN_CHAPTERS,
                CacheConfig.LEARN_TOPICS,
                CacheConfig.LEARN_CONTENT_ITEMS,
                CacheConfig.LEARN_TOPIC_QUESTIONS,
                CacheConfig.LEARN_PYQ_LIST,
                CacheConfig.LEARN_PYQ_DETAIL,
                CacheConfig.DEV_COURSES,
                CacheConfig.DEV_COURSE_SYLLABUS
        );
        for (String name : expected) {
            assertNotNull(cacheManager.getCache(name), "Missing cache: " + name);
        }
    }

    @Test
    void learnContentAndDevCoursesCachesHitAndEvictOnAdminMutation() {
        reset(examTypeRepository, courseRepository);

        LearnExamType exam = new LearnExamType();
        exam.setId(UUID.randomUUID());
        exam.setName("Class 10");
        when(examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc()).thenReturn(List.of(exam));
        when(examTypeRepository.save(any(LearnExamType.class))).thenAnswer(inv -> inv.getArgument(0));

        assertEquals(1, learnContentService.getAllExamTypes().size());
        assertEquals(1, learnContentService.getAllExamTypes().size());
        verify(examTypeRepository, times(1)).findByIsActiveTrueOrderByDisplayOrderAsc();

        AdminExamDto dto = new AdminExamDto();
        dto.setName("Class 11");
        adminCurriculumService.createExam(dto);

        learnContentService.getAllExamTypes();
        verify(examTypeRepository, times(2)).findByIsActiveTrueOrderByDisplayOrderAsc();

        Course course = new Course();
        course.setId(UUID.randomUUID());
        course.setTitle("Backend Track");
        when(courseRepository.findAll()).thenReturn(List.of(course));
        when(courseRepository.save(any(Course.class))).thenAnswer(inv -> inv.getArgument(0));

        assertEquals(1, coursePlayerService.getAllCourses().size());
        assertEquals(1, coursePlayerService.getAllCourses().size());
        verify(courseRepository, times(1)).findAll();

        CourseRequestDto courseReq = new CourseRequestDto();
        courseReq.setTitle("AI Track");
        courseReq.setPrice(0);
        adminLmsService.createCourse(courseReq);

        coursePlayerService.getAllCourses();
        verify(courseRepository, times(2)).findAll();
    }

    @Test
    void xpSyncRunnerIsDisabledByDefaultAndPdfSweepSkipsWhenDisabled() {
        new ApplicationContextRunner()
                .withUserConfiguration(XpSyncRunner.class)
                .withBean(LearnUserRepository.class, () -> mock(LearnUserRepository.class))
                .withBean(LearnXpLogRepository.class, () -> mock(LearnXpLogRepository.class))
                .run(ctx -> assertEquals(0, ctx.getBeansOfType(XpSyncRunner.class).size()));

        LearnPyqPaperRepository paperRepo = mock(LearnPyqPaperRepository.class);
        LearnContentItemRepository itemRepo = mock(LearnContentItemRepository.class);
        LearnPyqService pyqService = new LearnPyqService(
                paperRepo,
                mock(LearnPyqQuestionRepository.class),
                itemRepo,
                mock(StorageService.class),
                new ObjectMapper(),
                mock(PdfWatermarkSanitizerService.class),
                mock(com.devlens.learn.service.StorageUrlResolver.class)
        );
        pyqService.sanitizeExistingStoredPdfsOnStartup();
        verifyNoInteractions(paperRepo, itemRepo);
    }
}
