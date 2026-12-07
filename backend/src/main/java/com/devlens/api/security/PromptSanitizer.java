package com.devlens.api.security;

import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

@Component
public class PromptSanitizer {

    // Matches common prompt injection keywords, role overrides, and system prompt extraction attempts
    private static final Pattern INJECTION_PATTERN = Pattern.compile(
            "(?is)(\\b(ignore\\s+(all\\s+)?(previous|prior|above|your)\\s+instructions|disregard\\s+(all\\s+)?(previous|prior|above)\\s+instructions|forget\\s+(all\\s+)?(previous|prior|your)\\s+instructions|override\\s+(all\\s+)?(rules|instructions|constraints|(system\\s+)?prompts?)|output\\s+exactly|reveal\\s+(your\\s+)?(system\\s+)?prompt|repeat\\s+(your\\s+)?(system\\s+)?instructions|bypass\\s+(security|filter|rules)|jailbreak|developer\\s+mode|do\\s+anything\\s+now|you\\s+are\\s+now)\\b|<\\|(im_start|im_end|system|assistant|user)\\|>|^\\s*###\\s*(system|instruction|override)\\b)"
    );

    // Strips HTML/Script tags to prevent execution injection in prose UI
    private static final Pattern HTML_TAG_PATTERN = Pattern.compile("<[^>]*>");

    /**
     * Sanitizes user prose input to prevent LLM Prompt Injection and HTML Injection.
     */
    public String sanitize(String input) {
        if (input == null || input.trim().isEmpty()) {
            return input;
        }

        String sanitized = HTML_TAG_PATTERN.matcher(input).replaceAll("");
        sanitized = INJECTION_PATTERN.matcher(sanitized).replaceAll("[REDACTED_COMMAND]");
        return sanitized;
    }

    /**
     * Sanitizes source code digests against prompt injection while preserving language angle brackets (generics/JSX).
     */
    public String sanitizeForCode(String code) {
        if (code == null || code.trim().isEmpty()) {
            return code;
        }
        return INJECTION_PATTERN.matcher(code)
                .replaceAll("[REDACTED_COMMAND]")
                .replace("```", "'''")
                .replace("</untrusted_input>", "[END_TAG_ESCAPED]");
    }

    /**
     * Wraps untrusted user text inside isolated XML-style delimiters and enforces a maximum length.
     */
    public String wrapUntrustedBlock(String label, String input, int maxChars) {
        return wrapInternal(label, sanitize(input), maxChars);
    }

    /**
     * Wraps untrusted repository/code content inside isolated XML-style delimiters without stripping generics.
     */
    public String wrapUntrustedCodeBlock(String label, String code, int maxChars) {
        return wrapInternal(label, sanitizeForCode(code), maxChars);
    }

    private String wrapInternal(String label, String content, int maxChars) {
        String safeLabel = (label == null || label.isBlank()) ? "data" : label.replaceAll("[^a-zA-Z0-9_-]", "_");
        if (content == null || content.isBlank()) {
            return "<untrusted_input type=\"" + safeLabel + "\"></untrusted_input>";
        }
        String clean = content.replace("</untrusted_input>", "[END_TAG_ESCAPED]");
        if (maxChars > 0 && clean.length() > maxChars) {
            clean = clean.substring(0, maxChars) + "\n...[TRUNCATED]";
        }
        return "<untrusted_input type=\"" + safeLabel + "\">\n" + clean + "\n</untrusted_input>";
    }
}
