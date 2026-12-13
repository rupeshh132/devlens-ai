package com.devlens.learn.service;

import com.devlens.api.service.storage.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class StorageUrlResolver {

    public static final String STORAGE_PREFIX = "storage://";
    public static final int VIDEO_TTL_SECONDS = 3600;
    public static final int PDF_TTL_SECONDS = 300;

    private final StorageService storageService;

    @Value("${supabase.url:}")
    private String supabaseUrl;

    @Value("${supabase.storage.public-bucket:devlens-storage}")
    private String publicBucket;

    @Value("${supabase.storage.private-bucket:devlens-private}")
    private String privateBucket;

    public record BucketPath(String bucket, String path) {}

    public boolean isStorageUri(String url) {
        return url != null && url.startsWith(STORAGE_PREFIX);
    }

    public boolean isSignedStorageUrl(String url) {
        return url != null && (url.contains("/storage/v1/object/sign/") || url.contains("token="));
    }

    public BucketPath parseStorageUri(String storageUri) {
        if (!isStorageUri(storageUri)) {
            throw new IllegalArgumentException("Not a storage:// URI");
        }
        String remainder = storageUri.substring(STORAGE_PREFIX.length());
        int slash = remainder.indexOf('/');
        if (slash <= 0 || slash == remainder.length() - 1) {
            throw new IllegalArgumentException("Invalid storage:// URI: " + storageUri);
        }
        return new BucketPath(remainder.substring(0, slash), remainder.substring(slash + 1));
    }

    public String resolveForViewer(String rawUrl, int ttlSeconds) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return null;
        }
        if (!isStorageUri(rawUrl)) {
            return rawUrl;
        }
        BucketPath bp = parseStorageUri(rawUrl);
        return storageService.createSignedUrl(bp.bucket(), bp.path(), ttlSeconds);
    }

    public byte[] downloadStorageBytes(String storageUri) {
        BucketPath bp = parseStorageUri(storageUri);
        return storageService.downloadFile(bp.bucket(), bp.path());
    }

    public String movePublicUrlToPrivateIfManaged(String rawUrl, String contentType) {
        if (rawUrl == null || rawUrl.isBlank() || isStorageUri(rawUrl)) {
            return rawUrl;
        }
        String marker = "/storage/v1/object/public/";
        int idx = rawUrl.indexOf(marker);
        if (idx < 0) {
            return rawUrl;
        }
        String rest = rawUrl.substring(idx + marker.length());
        int slash = rest.indexOf('/');
        if (slash <= 0 || slash == rest.length() - 1) {
            return rawUrl;
        }
        String srcBucket = rest.substring(0, slash);
        String path = rest.substring(slash + 1);
        if (!srcBucket.equals(publicBucket)) {
            return rawUrl;
        }
        storageService.moveFile(srcBucket, path, privateBucket, path, contentType);
        return STORAGE_PREFIX + privateBucket + "/" + path;
    }

    public String getPublicBucket() {
        return publicBucket;
    }

    public String getPrivateBucket() {
        return privateBucket;
    }
}
