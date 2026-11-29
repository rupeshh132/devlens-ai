package com.devlens.api.service;

import com.devlens.api.dto.RepositoryResponse;
import com.devlens.api.entity.Repository;
import com.devlens.api.entity.RepositoryProvider;
import com.devlens.api.entity.User;
import com.devlens.api.integration.git.WorkspaceManager;
import com.devlens.api.integration.github.GitHubClient;
import com.devlens.api.integration.github.GitHubService;
import com.devlens.api.mapper.RepositoryMapper;
import com.devlens.api.repository.AnalysisJobRepository;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RepositoryServiceUploadTest {

    @Mock
    private RepositoryRepository repositoryRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RepositoryMapper repositoryMapper;
    @Mock
    private GitHubService gitHubService;
    @Mock
    private GitHubClient gitHubClient;
    @Mock
    private AnalysisJobRepository analysisJobRepository;
    @Mock
    private WorkspaceManager workspaceManager;

    @InjectMocks
    private RepositoryService repositoryService;

    @TempDir
    Path tempDir;

    @Test
    void uploadLocalArchiveExtractsSafeSourceFilesAndDetectsLanguage() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID repoId = UUID.randomUUID();
        User user = User.builder().id(userId).firstName("Rupesh").lastName("V").email("r@example.com").build();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            zos.putNextEntry(new ZipEntry("src/Main.java"));
            zos.write("public class Main {}".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("src/Helper.java"));
            zos.write("class Helper {}".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("node_modules/pkg/index.js"));
            zos.write("console.log('ignored');".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }

        MockMultipartFile file = new MockMultipartFile("file", "my-app.zip", "application/zip", baos.toByteArray());

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(repositoryRepository.save(any(Repository.class))).thenAnswer(inv -> {
            Repository r = inv.getArgument(0);
            if (r.getId() == null) r.setId(repoId);
            return r;
        });
        Path workspace = tempDir.resolve(repoId.toString());
        Files.createDirectories(workspace);
        when(workspaceManager.prepareWorkspace(repoId)).thenReturn(workspace);
        when(analysisJobRepository.findFirstByRepositoryIdOrderByCreatedAtDesc(repoId)).thenReturn(Optional.empty());
        when(repositoryMapper.toResponse(any(Repository.class))).thenAnswer(inv -> {
            Repository r = inv.getArgument(0);
            RepositoryResponse resp = new RepositoryResponse();
            resp.setId(r.getId());
            resp.setName(r.getName());
            resp.setLanguage(r.getLanguage());
            resp.setProvider(r.getProvider());
            return resp;
        });

        RepositoryResponse response = repositoryService.uploadLocalArchive(userId, file, "Custom App");

        assertEquals("Custom App", response.getName());
        assertEquals("Java", response.getLanguage());
        assertEquals(RepositoryProvider.LOCAL, response.getProvider());
        assertTrue(Files.exists(workspace.resolve("src/Main.java")));
        assertFalse(Files.exists(workspace.resolve("node_modules/pkg/index.js")));
    }

    @Test
    void uploadLocalArchiveRejectsZipSlipTraversal() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID repoId = UUID.randomUUID();
        User user = User.builder().id(userId).firstName("Rupesh").lastName("V").email("r@example.com").build();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            zos.putNextEntry(new ZipEntry("../../evil.txt"));
            zos.write("bad".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }

        MockMultipartFile file = new MockMultipartFile("file", "bad.zip", "application/zip", baos.toByteArray());

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(repositoryRepository.save(any(Repository.class))).thenAnswer(inv -> {
            Repository r = inv.getArgument(0);
            if (r.getId() == null) r.setId(repoId);
            return r;
        });
        Path workspace = tempDir.resolve(repoId.toString());
        Files.createDirectories(workspace);
        when(workspaceManager.prepareWorkspace(repoId)).thenReturn(workspace);

        assertThrows(IllegalArgumentException.class,
                () -> repositoryService.uploadLocalArchive(userId, file, null));
        verify(workspaceManager).cleanWorkspace(repoId);
    }
}
