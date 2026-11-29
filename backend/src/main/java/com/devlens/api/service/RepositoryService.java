package com.devlens.api.service;

import com.devlens.api.dto.CommitResponse;
import com.devlens.api.dto.CreateRepositoryRequest;
import com.devlens.api.dto.RepositoryResponse;
import com.devlens.api.dto.UpdateRepositoryRequest;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryProvider;
import com.devlens.api.entity.RepositoryStatus;
import com.devlens.api.entity.RepositoryVisibility;
import com.devlens.api.entity.User;
import com.devlens.api.exception.DuplicateResourceException;
import com.devlens.api.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import com.devlens.api.integration.git.WorkspaceManager;
import com.devlens.api.integration.github.GitHubClient;
import com.devlens.api.integration.github.GitHubCommitDto;
import com.devlens.api.integration.github.GitHubMetadata;
import com.devlens.api.integration.github.GitHubService;
import com.devlens.api.mapper.RepositoryMapper;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.scanner.IgnoreRules;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import com.devlens.api.entity.AnalysisJob;
import com.devlens.api.repository.AnalysisJobRepository;

@Slf4j
@Service
@RequiredArgsConstructor
public class RepositoryService {

    private static final long MAX_ZIP_UPLOAD_BYTES = 50L * 1024 * 1024;
    private static final long MAX_EXTRACTED_BYTES = 100L * 1024 * 1024;
    private static final int MAX_ZIP_ENTRIES = 5000;

    private final RepositoryRepository repositoryRepository;
    private final UserRepository userRepository;
    private final RepositoryMapper repositoryMapper;
    private final GitHubService gitHubService;
    private final GitHubClient gitHubClient;
    private final AnalysisJobRepository analysisJobRepository;
    private final WorkspaceManager workspaceManager;

    @Transactional
    public RepositoryResponse addRepository(UUID userId, CreateRepositoryRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!gitHubService.validateUrl(request.getUrl())) {
            throw new IllegalArgumentException("Invalid GitHub URL format");
        }

        if (repositoryRepository.existsByUrlAndUserIdAndStatusNot(request.getUrl(), userId, RepositoryStatus.DELETED)) {
            throw new DuplicateResourceException("Repository with this URL already exists for the user");
        }

        Repository repository = repositoryMapper.toEntity(request);
        repository.setUser(user);
        repository.setStatus(RepositoryStatus.ACTIVE);
        
        try {
            GitHubMetadata metadata = gitHubService.syncRepository(repository.getUrl());
            repository.setName(metadata.getName());
            if (metadata.getDefaultBranch() != null) {
                repository.setBranch(metadata.getDefaultBranch());
            }
            if (metadata.getVisibility() != null) {
                repository.setVisibility(metadata.getVisibility());
            }
            repository.setLanguage(metadata.getPrimaryLanguage());
            repository.setDescription(metadata.getDescription());
            repository.setStars(metadata.getStars());
        } catch (Exception e) {
            log.warn("Failed to fetch initial GitHub metadata for {}: {}", request.getUrl(), e.getMessage());
        }

        repository = repositoryRepository.save(repository);
        return mapToResponseWithAnalysis(repository);
    }

    @Transactional(readOnly = true)
    public Page<RepositoryResponse> listRepositories(UUID userId, String name, Pageable pageable) {
        Page<Repository> repositories;
        
        if (name != null && !name.isBlank()) {
            repositories = repositoryRepository.findByUserIdAndNameContainingIgnoreCaseAndStatusNot(
                    userId, name, RepositoryStatus.DELETED, pageable);
        } else {
            repositories = repositoryRepository.findByUserIdAndStatusNot(
                    userId, RepositoryStatus.DELETED, pageable);
        }

        return repositories.map(this::mapToResponseWithAnalysis);
    }

    @Transactional(readOnly = true)
    public RepositoryResponse getRepository(UUID userId, UUID repositoryId) {
        Repository repository = getRepositoryEntity(userId, repositoryId);
        return mapToResponseWithAnalysis(repository);
    }

    @Transactional
    public RepositoryResponse updateRepository(UUID userId, UUID repositoryId, UpdateRepositoryRequest request) {
        Repository repository = getRepositoryEntity(userId, repositoryId);

        if (request.getName() != null && !request.getName().isBlank()) {
            repository.setName(request.getName());
        }
        if (request.getBranch() != null && !request.getBranch().isBlank()) {
            repository.setBranch(request.getBranch());
        }
        if (request.getVisibility() != null) {
            repository.setVisibility(request.getVisibility());
        }

        repository = repositoryRepository.save(repository);
        return mapToResponseWithAnalysis(repository);
    }

    @Transactional
    public void deleteRepository(UUID userId, UUID repositoryId) {
        Repository repository = getRepositoryEntity(userId, repositoryId);
        repository.setStatus(RepositoryStatus.DELETED);
        repositoryRepository.save(repository);
    }

    private Repository getRepositoryEntity(UUID userId, UUID repositoryId) {
        return repositoryRepository.findByIdAndUserIdAndStatusNot(repositoryId, userId, RepositoryStatus.DELETED)
                .orElseThrow(() -> new ResourceNotFoundException("Repository not found or access denied"));
    }

    @Transactional
    public RepositoryResponse uploadLocalArchive(UUID userId, MultipartFile file, String customName) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a .zip archive to upload");
        }
        if (file.getSize() > MAX_ZIP_UPLOAD_BYTES) {
            throw new IllegalArgumentException("Archive exceeds maximum allowed size of 50MB");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "project.zip";
        if (!originalName.toLowerCase().endsWith(".zip")) {
            throw new IllegalArgumentException("Only .zip code archives are supported");
        }

        String strippedName = originalName.replaceAll("(?i)\\.zip$", "").trim();
        String projectName = (customName != null && !customName.isBlank())
                ? customName.trim()
                : (strippedName.isBlank() ? "local-project" : strippedName);

        String ownerLabel = (user.getFirstName() != null && !user.getFirstName().isBlank())
                ? user.getFirstName().trim()
                : "Local";

        Repository repository = Repository.builder()
                .name(projectName)
                .owner(ownerLabel)
                .url("local://" + UUID.randomUUID())
                .branch("local")
                .visibility(RepositoryVisibility.PRIVATE)
                .provider(RepositoryProvider.LOCAL)
                .status(RepositoryStatus.ACTIVE)
                .user(user)
                .stars(0)
                .build();

        repository = repositoryRepository.save(repository);

        Path workspacePath = workspaceManager.prepareWorkspace(repository.getId());
        Map<String, Integer> languageCounts = new HashMap<>();
        int extractedFiles = 0;

        try (InputStream is = file.getInputStream();
             ZipInputStream zis = new ZipInputStream(is)) {

            long totalBytes = 0;
            int entryCount = 0;
            ZipEntry entry;
            byte[] buffer = new byte[8192];

            while ((entry = zis.getNextEntry()) != null) {
                if (++entryCount > MAX_ZIP_ENTRIES) {
                    throw new IllegalArgumentException("Archive contains too many entries (max " + MAX_ZIP_ENTRIES + ")");
                }

                Path resolved = workspacePath.resolve(entry.getName()).normalize();
                if (!resolved.startsWith(workspacePath)) {
                    throw new IllegalArgumentException("Invalid archive entry path: " + entry.getName());
                }

                Path relative = workspacePath.relativize(resolved);
                if (relative.toString().isBlank() || IgnoreRules.shouldIgnore(relative)) {
                    zis.closeEntry();
                    continue;
                }

                if (entry.isDirectory()) {
                    Files.createDirectories(resolved);
                } else {
                    if (resolved.getParent() != null) {
                        Files.createDirectories(resolved.getParent());
                    }
                    try (var out = Files.newOutputStream(resolved)) {
                        int len;
                        while ((len = zis.read(buffer)) > 0) {
                            totalBytes += len;
                            if (totalBytes > MAX_EXTRACTED_BYTES) {
                                throw new IllegalArgumentException("Extracted archive exceeds 100MB safety limit");
                            }
                            out.write(buffer, 0, len);
                        }
                    }
                    extractedFiles++;
                    String detected = detectLanguageFromFileName(resolved.getFileName().toString());
                    if (detected != null) {
                        languageCounts.merge(detected, 1, Integer::sum);
                    }
                }
                zis.closeEntry();
            }
        } catch (IllegalArgumentException e) {
            workspaceManager.cleanWorkspace(repository.getId());
            throw e;
        } catch (IOException e) {
            workspaceManager.cleanWorkspace(repository.getId());
            throw new IllegalArgumentException("Failed to extract zip archive: " + e.getMessage());
        }

        if (extractedFiles == 0) {
            workspaceManager.cleanWorkspace(repository.getId());
            throw new IllegalArgumentException("No readable source files were found inside the zip archive");
        }

        String primaryLanguage = languageCounts.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("Unknown");

        repository.setLanguage(primaryLanguage);
        repository.setDescription("Uploaded local code archive (" + extractedFiles + " files)");
        repository = repositoryRepository.save(repository);
        workspaceManager.recordAccess(repository.getId());

        return mapToResponseWithAnalysis(repository);
    }

    private String detectLanguageFromFileName(String fileName) {
        int dot = fileName.lastIndexOf('.');
        if (dot <= 0 || dot == fileName.length() - 1) return null;
        return switch (fileName.substring(dot + 1).toLowerCase()) {
            case "java" -> "Java";
            case "ts", "tsx" -> "TypeScript";
            case "js", "jsx" -> "JavaScript";
            case "py" -> "Python";
            case "go" -> "Go";
            case "rs" -> "Rust";
            case "cpp", "cc", "cxx", "c" -> "C/C++";
            case "cs" -> "C#";
            case "php" -> "PHP";
            case "rb" -> "Ruby";
            case "kt" -> "Kotlin";
            case "sql" -> "SQL";
            case "html" -> "HTML";
            case "css", "scss" -> "CSS";
            default -> null;
        };
    }

    @Transactional
    public RepositoryResponse syncRepository(UUID userId, UUID repositoryId) {
        Repository repository = getRepositoryEntity(userId, repositoryId);

        if (repository.getProvider() == RepositoryProvider.LOCAL) {
            throw new IllegalArgumentException("Local archive projects cannot sync metadata from GitHub.");
        }

        GitHubMetadata metadata = gitHubService.syncRepository(repository.getUrl());
        
        repository.setName(metadata.getName());
        repository.setBranch(metadata.getDefaultBranch());
        repository.setVisibility(metadata.getVisibility());
        repository.setLanguage(metadata.getPrimaryLanguage());
        repository.setDescription(metadata.getDescription());
        repository.setStars(metadata.getStars());
        
        repository = repositoryRepository.save(repository);
        return mapToResponseWithAnalysis(repository);
    }

    @Transactional(readOnly = true)
    public List<CommitResponse> getCommits(UUID userId, UUID repositoryId, int limit) {
        Repository repository = getRepositoryEntity(userId, repositoryId);
        if (repository.getProvider() == RepositoryProvider.LOCAL) {
            return List.of();
        }
        GitHubService.GitHubRepoOwner repoInfo = gitHubService.extractOwnerAndRepo(repository.getUrl());
        String branch = repository.getBranch() != null ? repository.getBranch() : "main";
        List<GitHubCommitDto> commits = gitHubClient.getCommits(repoInfo.owner(), repoInfo.repo(), branch, limit);
        return commits.stream().map(c -> {
            String message = c.getCommit() != null ? c.getCommit().getMessage() : "";
            // Use first line of commit message only
            if (message.contains("\n")) message = message.substring(0, message.indexOf("\n"));
            String authorName = (c.getCommit() != null && c.getCommit().getAuthor() != null)
                    ? c.getCommit().getAuthor().getName()
                    : (c.getAuthor() != null ? c.getAuthor().getLogin() : "Unknown");
            String date = (c.getCommit() != null && c.getCommit().getCommitter() != null)
                    ? c.getCommit().getCommitter().getDate() : null;
            return new CommitResponse(c.getSha() != null ? c.getSha().substring(0, 7) : "", message, authorName, date);
        }).toList();
    }

    @Transactional
    public RepositoryResponse toggleFavorite(UUID userId, UUID repositoryId) {
        Repository repository = getRepositoryEntity(userId, repositoryId);
        repository.setFavorite(!repository.isFavorite());
        repository = repositoryRepository.save(repository);
        return mapToResponseWithAnalysis(repository);
    }

    private RepositoryResponse mapToResponseWithAnalysis(Repository repository) {
        RepositoryResponse response = repositoryMapper.toResponse(repository);
        Optional<AnalysisJob> latestJobOpt = analysisJobRepository.findFirstByRepositoryIdOrderByCreatedAtDesc(repository.getId());
        if (latestJobOpt.isPresent()) {
            AnalysisJob latestJob = latestJobOpt.get();
            response.setLastAnalysisScore(latestJob.getScore());
            response.setLastAnalysisStatus(latestJob.getStatus() != null ? latestJob.getStatus().name() : null);
            response.setLastAnalyzedAt(latestJob.getCompletedAt() != null ? latestJob.getCompletedAt() : latestJob.getCreatedAt());
        }
        return response;
    }
}
