package com.devlens.api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

public class RequestSizeLimitFilter extends OncePerRequestFilter {

    private static final long MB = 1024L * 1024L;
    private static final long MAX_NON_UPLOAD_BYTES = 1L * MB;
    private static final long MAX_GITHUB_WEBHOOK_BYTES = 5L * MB;
    private static final long MAX_RESUME_UPLOAD_BYTES = 10L * MB;
    private static final long MAX_REPO_UPLOAD_BYTES = 10L * MB;
    private static final long MAX_PYQ_PDF_UPLOAD_BYTES = 25L * MB;
    private static final long MAX_CONTENT_UPLOAD_BYTES = 50L * MB;
    private static final long MAX_QUESTION_IMPORT_BYTES = 10L * MB;

    private static final Map<String, Long> EXACT_MULTIPART_LIMITS = Map.of(
            "/api/v1/resumes", MAX_RESUME_UPLOAD_BYTES,
            "/api/v1/resumes/tailor", MAX_RESUME_UPLOAD_BYTES,
            "/api/v1/repositories/upload", MAX_REPO_UPLOAD_BYTES
    );

    private static final Pattern PYQ_UPLOAD_PATH =
            Pattern.compile("^/api/v1/learn/admin/pyq/[^/]+/(?:upload-pdf|upload-solution)$");
    private static final Pattern CONTENT_UPLOAD_PATH =
            Pattern.compile("^/api/v1/learn/admin/content/upload/[^/]+$");
    private static final Pattern QUESTION_IMPORT_PATH =
            Pattern.compile("^/api/v1/learn/admin/import/questions/[^/]+$");

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        long maxBytes = resolveMaxRequestBytes(request.getMethod(), request.getRequestURI(), request.getContentType());

        long contentLength = request.getContentLengthLong();
        if (contentLength > maxBytes) {
            writePayloadTooLarge(response, maxBytes);
            return;
        }

        HttpServletRequest boundedRequest = new BoundedBodyRequestWrapper(request, maxBytes);
        try {
            filterChain.doFilter(boundedRequest, response);
        } catch (PayloadTooLargeException ex) {
            if (!response.isCommitted()) {
                writePayloadTooLarge(response, maxBytes);
            }
        }
    }

    static long resolveMaxRequestBytes(String method, String path, String contentType) {
        if (path == null || !"POST".equalsIgnoreCase(method)) {
            return MAX_NON_UPLOAD_BYTES;
        }
        if ("/api/v1/webhooks/github".equals(path)) {
            return MAX_GITHUB_WEBHOOK_BYTES;
        }
        if (!isMultipartFormData(contentType)) {
            return MAX_NON_UPLOAD_BYTES;
        }
        Long exactLimit = EXACT_MULTIPART_LIMITS.get(path);
        if (exactLimit != null) {
            return exactLimit;
        }
        if (PYQ_UPLOAD_PATH.matcher(path).matches()) {
            return MAX_PYQ_PDF_UPLOAD_BYTES;
        }
        if (CONTENT_UPLOAD_PATH.matcher(path).matches()) {
            return MAX_CONTENT_UPLOAD_BYTES;
        }
        if (QUESTION_IMPORT_PATH.matcher(path).matches()) {
            return MAX_QUESTION_IMPORT_BYTES;
        }
        return MAX_NON_UPLOAD_BYTES;
    }

    private static boolean isMultipartFormData(String contentType) {
        if (contentType == null) {
            return false;
        }
        String normalized = contentType.toLowerCase(Locale.ROOT).trim();
        return normalized.equals("multipart/form-data") || normalized.startsWith("multipart/form-data;");
    }

    private static void writePayloadTooLarge(HttpServletResponse response, long maxBytes) throws IOException {
        response.setStatus(413);
        response.setContentType("application/json");
        long maxMb = Math.max(1L, maxBytes / MB);
        response.getWriter().write("{\"status\":413,\"error\":\"Payload Too Large\",\"message\":\"Request body exceeds " + maxMb + " MB limit.\"}");
    }

    static class PayloadTooLargeException extends RuntimeException {}

    static class BoundedBodyRequestWrapper extends HttpServletRequestWrapper {
        private final long maxBytes;

        BoundedBodyRequestWrapper(HttpServletRequest request, long maxBytes) {
            super(request);
            this.maxBytes = maxBytes;
        }

        @Override
        public ServletInputStream getInputStream() throws IOException {
            ServletInputStream delegate = super.getInputStream();
            return new ServletInputStream() {
                private long readCount = 0;

                @Override public boolean isFinished() { return delegate.isFinished(); }
                @Override public boolean isReady() { return delegate.isReady(); }
                @Override public void setReadListener(ReadListener readListener) { delegate.setReadListener(readListener); }

                @Override
                public int read() throws IOException {
                    int b = delegate.read();
                    if (b != -1 && ++readCount > maxBytes) {
                        throw new PayloadTooLargeException();
                    }
                    return b;
                }

                @Override
                public int read(byte[] b, int off, int len) throws IOException {
                    int n = delegate.read(b, off, len);
                    if (n > 0) {
                        readCount += n;
                        if (readCount > maxBytes) {
                            throw new PayloadTooLargeException();
                        }
                    }
                    return n;
                }
            };
        }
    }
}
