package com.devlens.api.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

@Configuration
public class OtpCleanupConfig {

    @Bean(name = "otpCleanupExecutor")
    public Executor otpCleanupExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(1);
        executor.setQueueCapacity(4);
        executor.setThreadNamePrefix("otp-cleanup-");
        executor.setRejectedExecutionHandler((r, pool) -> {
            // Drop duplicate queued cleanup tasks rather than blocking caller threads
        });
        executor.initialize();
        return executor;
    }
}
