package com.devlens.api.security;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.validation.annotation.Validated;

@Data
@Validated
@Configuration
@ConfigurationProperties(prefix = "security.jwt")
public class JwtProperties {
    @NotBlank(message = "security.jwt.secret-key must be configured")
    @Size(min = 32, message = "security.jwt.secret-key must be at least 32 characters")
    private String secretKey;
    private long expiration = 86400000; // 24 hours in milliseconds
}
