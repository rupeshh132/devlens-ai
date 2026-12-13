package com.devlens.api.exception;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.*;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GlobalExceptionHandlerTest {

    @RestController
    static class DummyController {
        record Req(@NotBlank(message = "Email is required") String email) {}

        @GetMapping("/boom-runtime")
        String boomRuntime() {
            throw new RuntimeException("secret detail: jdbc:postgresql://internal/db");
        }

        @GetMapping("/boom-checked")
        String boomChecked() throws Exception {
            throw new Exception("secret detail: stack trace leak");
        }

        @GetMapping("/boom-illegal")
        String boomIllegal() {
            throw new IllegalArgumentException("secret detail: internal token");
        }

        @GetMapping("/boom-denied")
        String boomDenied() {
            throw new AccessDeniedException("secret detail: admin role check");
        }

        @GetMapping("/boom-dup")
        String boomDup() {
            throw new DuplicateResourceException("Email is already registered");
        }

        @PostMapping("/boom-valid")
        String boomValid(@Valid @RequestBody Req req) {
            return "ok";
        }
    }

    private final MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new DummyController())
            .setControllerAdvice(new GlobalExceptionHandler())
            .build();

    @Test
    void hidesInternalExceptionMessages() throws Exception {
        for (String path : new String[]{"/boom-runtime", "/boom-checked"}) {
            mockMvc.perform(get(path))
                    .andExpect(status().isInternalServerError())
                    .andExpect(content().string(not(containsString("secret detail"))));
        }

        mockMvc.perform(get("/boom-illegal"))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("secret detail"))))
                .andExpect(jsonPath("$.message").value("Invalid request"));

        mockMvc.perform(get("/boom-denied"))
                .andExpect(status().isForbidden())
                .andExpect(content().string(not(containsString("secret detail"))))
                .andExpect(jsonPath("$.message").value("Access denied"));
    }

    @Test
    void preservesAuthoredValidationAndBusinessMessages() throws Exception {
        mockMvc.perform(get("/boom-dup"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is already registered"));

        mockMvc.perform(post("/boom-valid")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("Email is required")));
    }
}
