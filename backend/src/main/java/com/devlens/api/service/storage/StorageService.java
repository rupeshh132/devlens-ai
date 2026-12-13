package com.devlens.api.service.storage;

public interface StorageService {
    String uploadFile(String bucket, String path, byte[] fileData, String contentType);
    String getPublicUrl(String bucket, String path);
    void deleteFile(String bucket, String path);
    String createSignedUrl(String bucket, String path, int expiresInSeconds);
    byte[] downloadFile(String bucket, String path);
    void moveFile(String sourceBucket, String sourcePath, String targetBucket, String targetPath, String contentType);
    default String getPrivateBucketWarning() { return null; }
}
