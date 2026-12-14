package com.devlens.learn.controller;

import com.devlens.learn.dto.PyqPaperView;
import com.devlens.learn.service.LearnEntitlementService;
import com.devlens.learn.service.LearnPyqService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/learn/pyq")
@RequiredArgsConstructor
public class LearnPyqController {

    private final LearnPyqService pyqService;
    private final LearnEntitlementService entitlementService;

    @GetMapping
    public ResponseEntity<List<PyqPaperView>> getPapers(
            Authentication authentication,
            @RequestParam(required = false) String targetClass,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) Integer year,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        var access = entitlementService.resolveAccess(authentication);
        List<PyqPaperView> all = pyqService.getPaperViews(targetClass, subject, year, access);
        int safeSize = Math.max(1, Math.min(50, size));
        int safePage = Math.max(0, page);
        int from = Math.min(safePage * safeSize, all.size());
        int to = Math.min(from + safeSize, all.size());
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore().cachePrivate())
                .body(all.subList(from, to));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPaperWithQuestions(
            Authentication authentication,
            @PathVariable String id) {
        try {
            UUID uuid = UUID.fromString(id);
            var access = entitlementService.resolveAccess(authentication);
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.noStore().cachePrivate())
                    .body(pyqService.getPaperViewWithQuestions(uuid, access));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.NOT_FOUND)
                    .cacheControl(CacheControl.noStore().cachePrivate())
                    .body(Map.of("error", "Paper not found with ID: " + id));
        }
    }
}
