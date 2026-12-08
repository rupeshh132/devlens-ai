package com.devlens.api.config;

import org.springframework.cache.annotation.CacheEvict;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Invalidates Learn PYQ list and paper detail caches after admin PYQ mutations. */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@CacheEvict(
        cacheNames = {
                CacheConfig.LEARN_PYQ_LIST,
                CacheConfig.LEARN_PYQ_DETAIL
        },
        allEntries = true
)
public @interface EvictLearnPyqCache {
}
