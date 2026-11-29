package com.devlens.api.resume;

import com.devlens.api.entity.User;
import com.devlens.api.exception.AiRateLimitException;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;
import java.util.Map;
import com.devlens.api.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

@RestController
@RequestMapping("/api/v1/resumes")
@RequiredArgsConstructor
public class ResumeController {

    private final ResumeService resumeService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<?> uploadResume(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        
        try {
            UUID userId = currentUser.getId();
            
            Resume resume = resumeService.uploadAndParseResume(userId, file);
            return ResponseEntity.status(HttpStatus.CREATED).body(resume);
            
        } catch (AiRateLimitException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", e.getMessage(), "message", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage(), "message", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to process resume", "message", "Failed to process resume"));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<Resume> getMyLatestResume(@AuthenticationPrincipal UserPrincipal currentUser) {
        UUID userId = currentUser.getId();
        Resume resume = resumeService.getLatestResume(userId);
        return ResponseEntity.ok(resume);
    }

    @PostMapping("/tailor")
    public ResponseEntity<?> tailorResume(
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam("jobDescription") String jobDescription,
            @AuthenticationPrincipal UserPrincipal currentUser) {
        try {
            User user = userRepository.findById(currentUser.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            boolean isAdmin = "ADMIN".equalsIgnoreCase(String.valueOf(user.getRole()));
            boolean isPro = String.valueOf(user.getSubscriptionPlan()).toUpperCase().contains("PRO");
            if (!isAdmin && !isPro) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "Dev Pro subscription required for AI JD Resume Tailoring."));
            }

            String result = resumeService.tailorResume(currentUser.getId(), file, jobDescription);
            return ResponseEntity.ok(Map.of("result", result));
        } catch (AiRateLimitException e) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", e.getMessage()));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", e.getMessage()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Failed to tailor resume"));
        }
    }
}
