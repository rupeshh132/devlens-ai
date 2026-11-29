package com.devlens.api.integration.git;

import com.devlens.api.exception.GitOperationException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.eclipse.jgit.api.Git;
import org.eclipse.jgit.api.errors.GitAPIException;
import org.eclipse.jgit.diff.DiffEntry;
import org.eclipse.jgit.diff.DiffFormatter;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.ObjectReader;
import org.eclipse.jgit.revwalk.RevCommit;
import org.eclipse.jgit.revwalk.RevWalk;
import org.eclipse.jgit.treewalk.CanonicalTreeParser;
import org.eclipse.jgit.util.io.DisabledOutputStream;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.locks.Lock;

@Slf4j
@Service
@RequiredArgsConstructor
public class GitCloneService {

    private final WorkspaceManager workspaceManager;

    public void cloneRepository(UUID repositoryId, String url, String branch) {
        Lock lock = workspaceManager.getLock(repositoryId);
        lock.lock();
        try {
            Path workspace = workspaceManager.prepareWorkspace(repositoryId);
            log.info("Shallow cloning repository {} (branch: {}) into {}", url, branch, workspace);

            try (Git git = Git.cloneRepository()
                    .setURI(url)
                    .setDirectory(workspace.toFile())
                    .setBranch(branch)
                    .setDepth(1)
                    .call()) {
                log.info("Successfully shallow-cloned repository {}", repositoryId);
                workspaceManager.recordAccess(repositoryId);
            } catch (GitAPIException e) {
                workspaceManager.cleanWorkspace(repositoryId);
                throw new GitOperationException("Failed to clone repository: " + url, e);
            }
        } finally {
            lock.unlock();
        }
    }

    public String getHeadCommitSha(UUID repositoryId) {
        Path workspace = workspaceManager.getWorkspacePath(repositoryId);
        try (Git git = Git.open(workspace.toFile())) {
            ObjectId head = git.getRepository().resolve("HEAD");
            return head != null ? head.getName() : null;
        } catch (Exception e) {
            log.debug("Could not read HEAD commit SHA for {}: {}", repositoryId, e.getMessage());
            return null;
        }
    }

    /**
     * Returns relative file paths changed between oldSha and newSha, or null if diff is unavailable (e.g. shallow clone).
     */
    public Set<String> getChangedFiles(UUID repositoryId, String oldSha, String newSha) {
        if (oldSha == null || newSha == null || oldSha.equals(newSha)) {
            return null;
        }
        Path workspace = workspaceManager.getWorkspacePath(repositoryId);
        try (Git git = Git.open(workspace.toFile())) {
            var repo = git.getRepository();
            ObjectId oldId = repo.resolve(oldSha);
            ObjectId newId = repo.resolve(newSha);
            if (oldId == null || newId == null) {
                return null;
            }
            try (RevWalk revWalk = new RevWalk(repo);
                 ObjectReader reader = repo.newObjectReader();
                 DiffFormatter df = new DiffFormatter(DisabledOutputStream.INSTANCE)) {
                RevCommit oldCommit = revWalk.parseCommit(oldId);
                RevCommit newCommit = revWalk.parseCommit(newId);
                CanonicalTreeParser oldTree = new CanonicalTreeParser(null, reader, oldCommit.getTree().getId());
                CanonicalTreeParser newTree = new CanonicalTreeParser(null, reader, newCommit.getTree().getId());
                df.setRepository(repo);
                List<DiffEntry> diffs = df.scan(oldTree, newTree);
                Set<String> changed = new HashSet<>();
                for (DiffEntry entry : diffs) {
                    if (entry.getNewPath() != null && !DiffEntry.DEV_NULL.equals(entry.getNewPath())) {
                        changed.add(entry.getNewPath().replace('\\', '/'));
                    }
                }
                return changed;
            }
        } catch (Exception e) {
            log.debug("Diff unavailable between {} and {} for {}: {}", oldSha, newSha, repositoryId, e.getMessage());
            return null;
        }
    }

    public void pullLatest(UUID repositoryId, String url, String branch) {
        Lock lock = workspaceManager.getLock(repositoryId);
        lock.lock();
        try {
            if (!workspaceManager.workspaceExists(repositoryId)) {
                log.info("Workspace not found or corrupted for repository {}. Re-cloning...", repositoryId);
                // Temporarily release lock to call cloneRepository which re-acquires it
                lock.unlock();
                try {
                    cloneRepository(repositoryId, url, branch);
                } finally {
                    lock.lock(); // Re-acquire to satisfy finally block semantics below, or just return
                }
                return;
            }

            Path workspace = workspaceManager.getWorkspacePath(repositoryId);
            log.info("Pulling latest changes for repository {} in {}", repositoryId, workspace);

            try (Git git = Git.open(workspace.toFile())) {
                git.pull().call();
                checkoutBranchInternal(repositoryId, branch);
                log.info("Successfully pulled latest changes for repository {}", repositoryId);
                workspaceManager.recordAccess(repositoryId);
            } catch (IOException | GitAPIException e) {
                log.warn("Failed to pull changes for repository {}. Re-cloning...", repositoryId, e);
                // Temporarily release lock
                lock.unlock();
                try {
                    cloneRepository(repositoryId, url, branch);
                } finally {
                    lock.lock();
                }
            }
        } finally {
            lock.unlock();
        }
    }

    public void checkoutBranch(UUID repositoryId, String branch) {
        Lock lock = workspaceManager.getLock(repositoryId);
        lock.lock();
        try {
            checkoutBranchInternal(repositoryId, branch);
            workspaceManager.recordAccess(repositoryId);
        } finally {
            lock.unlock();
        }
    }

    private void checkoutBranchInternal(UUID repositoryId, String branch) {
        Path workspace = workspaceManager.getWorkspacePath(repositoryId);
        try (Git git = Git.open(workspace.toFile())) {
            git.checkout()
                    .setName(branch)
                    .call();
        } catch (IOException | GitAPIException e) {
            throw new GitOperationException("Failed to checkout branch: " + branch, e);
        }
    }

    public void deleteWorkspace(UUID repositoryId) {
        workspaceManager.cleanWorkspace(repositoryId);
    }
}
