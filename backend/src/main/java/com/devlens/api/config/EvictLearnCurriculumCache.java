package com.devlens.api.config;

import org.springframework.cache.annotation.CacheEvict;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Invalidates all Learn curriculum and topic content caches after admin mutations. */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@CacheEvict(
        cacheNames = {
                CacheConfig.LEARN_EXAMS,
                CacheConfig.LEARN_SUBJECTS,
                CacheConfig.LEARN_EXAM_INDEX,
                CacheConfig.LEARN_CHAPTERS,
                CacheConfig.LEARN_TOPICS,
                CacheConfig.LEARN_CONTENT_ITEMS,
                CacheConfig.LEARN_TOPIC_QUESTIONS
        },
        allEntries = true
)
public @interface EvictLearnCurriculumCache {
}
