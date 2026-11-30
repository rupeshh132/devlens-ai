package com.devlens.api.service.lms;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Certificate;
import com.devlens.api.entity.lms.CertificateType;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.Module;
import com.devlens.api.entity.lms.ModuleType;
import com.devlens.api.entity.lms.ProgressStatus;
import com.devlens.api.entity.lms.UserProgress;
import com.devlens.api.repository.lms.CertificateRepository;
import com.devlens.api.repository.lms.ModuleRepository;
import com.devlens.api.repository.lms.UserProgressRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CertificateService {

    private final CertificateRepository certificateRepository;
    private final ModuleRepository moduleRepository;
    private final UserProgressRepository userProgressRepository;

    @Transactional
    public void checkAndIssueCertificate(User user, Course course) {
        List<Module> allModules = moduleRepository.findByCourseIdOrderByOrderIndexAsc(course.getId());
        if (allModules.isEmpty()) {
            return;
        }

        List<UserProgress> userProgresses = userProgressRepository.findByUserIdAndModuleCourseId(user.getId(), course.getId());
        Map<UUID, UserProgress> progressByModuleId = userProgresses.stream()
                .filter(p -> p.getModule() != null && p.getModule().getId() != null)
                .collect(Collectors.toMap(p -> p.getModule().getId(), Function.identity(), (a, b) -> a));

        String verifiedProjectTitle = null;
        String verifiedRepoUrl = null;
        String verifiedDeployUrl = null;

        for (Module mod : allModules) {
            UserProgress progress = progressByModuleId.get(mod.getId());
            if (progress == null || progress.getStatus() != ProgressStatus.COMPLETED) {
                return;
            }
            if (mod.getType() == ModuleType.PROJECT) {
                if (isBlank(progress.getProjectRepoUrl()) || isBlank(progress.getProjectDeployUrl())) {
                    log.debug("Skipping certificate for user {} on course {}: project module {} missing repo/deploy URLs.",
                            user.getId(), course.getId(), mod.getId());
                    return;
                }
                verifiedProjectTitle = mod.getTitle();
                verifiedRepoUrl = progress.getProjectRepoUrl().trim();
                verifiedDeployUrl = progress.getProjectDeployUrl().trim();
            }
        }

        issueIfMissing(user, course, CertificateType.COURSE_COMPLETION, verifiedProjectTitle, verifiedRepoUrl, verifiedDeployUrl);
        issueIfMissing(user, course, CertificateType.VIRTUAL_INTERNSHIP, verifiedProjectTitle, verifiedRepoUrl, verifiedDeployUrl);
    }

    private void issueIfMissing(
            User user,
            Course course,
            CertificateType type,
            String projectTitle,
            String projectRepoUrl,
            String projectDeployUrl) {
        if (certificateRepository.findByUserIdAndCourseIdAndCertificateType(user.getId(), course.getId(), type).isPresent()) {
            return;
        }
        log.info("Issuing {} certificate to user {} for course {}.", type, user.getEmail(), course.getTitle());
        Certificate cert = Certificate.builder()
                .user(user)
                .course(course)
                .certificateType(type)
                .projectTitle(projectTitle)
                .projectRepoUrl(projectRepoUrl)
                .projectDeployUrl(projectDeployUrl)
                .certificateUrl(null)
                .build();
        certificateRepository.save(cert);
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
