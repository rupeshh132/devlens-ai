package com.devlens.api.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCache;
import org.springframework.cache.support.SimpleCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.List;

/**
 * Memory-bounded Caffeine cache configuration sized for 512 MB production containers.
 * Caches shared read-heavy curriculum, PYQ catalog, and developer course metadata while
 * keeping user-specific/auth/payment endpoints uncached.
 */
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String LEARN_EXAMS = "learnExams";
    public static final String LEARN_SUBJECTS = "learnSubjects";
    public static final String LEARN_EXAM_INDEX = "learnExamIndex";
    public static final String LEARN_CHAPTERS = "learnChapters";
    public static final String LEARN_TOPICS = "learnTopics";
    public static final String LEARN_CONTENT_ITEMS = "learnContentItems";
    public static final String LEARN_TOPIC_QUESTIONS = "learnTopicQuestions";

    public static final String LEARN_PYQ_LIST = "learnPyqList";
    public static final String LEARN_PYQ_DETAIL = "learnPyqDetail";

    public static final String DEV_COURSES = "devCourses";
    public static final String DEV_COURSE_SYLLABUS = "devCourseSyllabus";

    @Bean
    public CacheManager cacheManager() {
        SimpleCacheManager manager = new SimpleCacheManager();
        manager.setCaches(List.of(
                buildCache(LEARN_EXAMS, 20, Duration.ofMinutes(15)),
                buildCache(LEARN_SUBJECTS, 100, Duration.ofMinutes(15)),
                buildCache(LEARN_EXAM_INDEX, 50, Duration.ofMinutes(15)),
                buildCache(LEARN_CHAPTERS, 300, Duration.ofMinutes(15)),
                buildCache(LEARN_TOPICS, 600, Duration.ofMinutes(10)),
                buildCache(LEARN_CONTENT_ITEMS, 800, Duration.ofMinutes(10)),
                buildCache(LEARN_TOPIC_QUESTIONS, 500, Duration.ofMinutes(10)),
                buildCache(LEARN_PYQ_LIST, 200, Duration.ofMinutes(10)),
                buildCache(LEARN_PYQ_DETAIL, 150, Duration.ofMinutes(10)),
                buildCache(DEV_COURSES, 50, Duration.ofMinutes(10)),
                buildCache(DEV_COURSE_SYLLABUS, 100, Duration.ofMinutes(10))
        ));
        return manager;
    }

    private CaffeineCache buildCache(String name, long maxEntries, Duration ttl) {
        return new CaffeineCache(name, Caffeine.newBuilder()
                .maximumSize(maxEntries)
                .expireAfterWrite(ttl)
                .build());
    }
}
