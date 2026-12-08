package com.devlens.api.config;

import org.springframework.cache.annotation.CacheEvict;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Invalidates Developer Academy course catalog and syllabus caches after admin mutations. */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@CacheEvict(
        cacheNames = {
                CacheConfig.DEV_COURSES,
                CacheConfig.DEV_COURSE_SYLLABUS
        },
        allEntries = true
)
public @interface EvictDevCoursesCache {
}
