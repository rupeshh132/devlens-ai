package com.devlens.api.security;

import com.devlens.api.controller.UserController;
import com.devlens.api.dto.UpdateUserRequest;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.learn.controller.MockTestController;
import com.devlens.learn.entity.LearnTestAttempt;
import com.devlens.learn.repository.*;
import com.devlens.learn.security.LearnUserPrincipal;
import com.devlens.learn.service.LeaderboardService;
import com.devlens.learn.service.LearnLockerService;
import com.devlens.learn.service.MockTestService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class Batch1SecurityIdorProofTest {

    @Mock private LearnMockTestRepository mockTestRepository;
    @Mock private LearnTestQuestionRepository testQuestionRepository;
    @Mock private LearnQuestionRepository questionRepository;
    @Mock private LearnTestAttemptRepository attemptRepository;
    @Mock private LearnUserRepository userRepository;
    @Mock private LearnExamTypeRepository examTypeRepository;
    @Mock private LearnTopicRepository topicRepository;
    @Mock private LeaderboardService leaderboardService;
    @Mock private LearnLockerService lockerService;
    @Spy  private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private MockTestService mockTestService;

    @Test
    void p1_11_userControllerAdminEndpointsMustRequireAdminRole() {
        for (String methodName : new String[]{"getUserById", "getUsers", "updateUser", "deleteUser"}) {
            Method method = Arrays.stream(UserController.class.getDeclaredMethods())
                    .filter(m -> m.getName().equals(methodName))
                    .findFirst()
                    .orElseThrow(() -> new AssertionError("Missing method: " + methodName));

            PreAuthorize preAuth = method.getAnnotation(PreAuthorize.class);
            assertNotNull(preAuth, "UserController." + methodName + " must have @PreAuthorize");
            assertTrue(preAuth.value().contains("ADMIN"),
                    "UserController." + methodName + " must require ADMIN role");
        }
    }

    @Test
    void p1_11_updateUserRequestMustNotAllowRoleOrStatusMassAssignment() {
        Field[] fields = UpdateUserRequest.class.getDeclaredFields();
        for (Field f : fields) {
            assertNotEquals("role", f.getName(), "UpdateUserRequest must not contain role");
            assertNotEquals("status", f.getName(), "UpdateUserRequest must not contain status");
        }
    }

    @Test
    void p1_12_mockTestControllerAttemptEndpointsMustRequireAuthenticatedPrincipal() {
        for (String methodName : new String[]{"submitTest", "getAttemptDetails", "getAttemptReview"}) {
            Method method = Arrays.stream(MockTestController.class.getDeclaredMethods())
                    .filter(m -> m.getName().equals(methodName))
                    .findFirst()
                    .orElseThrow();

            boolean hasPrincipalParam = Arrays.stream(method.getParameterTypes())
                    .anyMatch(t -> t.equals(LearnUserPrincipal.class));
            assertTrue(hasPrincipalParam,
                    "MockTestController." + methodName + " must accept LearnUserPrincipal for ownership check");
        }
    }

    @Test
    void p1_12_mockTestServiceMustBlockCrossUserAttemptAccess() {
        UUID ownerId = UUID.randomUUID();
        UUID attackerId = UUID.randomUUID();
        UUID attemptId = UUID.randomUUID();

        LearnTestAttempt attempt = new LearnTestAttempt();
        attempt.setId(attemptId);
        attempt.setUserId(ownerId);
        attempt.setMockTestId(UUID.randomUUID());
        attempt.setStatus("IN_PROGRESS");
        attempt.setStartedAt(LocalDateTime.now());

        when(attemptRepository.findById(attemptId)).thenReturn(Optional.of(attempt));

        assertThrows(ResourceNotFoundException.class, () -> {
            Method m = MockTestService.class.getMethod("getAttemptDetails", UUID.class, UUID.class);
            try {
                m.invoke(mockTestService, attackerId, attemptId);
            } catch (java.lang.reflect.InvocationTargetException ite) {
                if (ite.getCause() instanceof RuntimeException re) throw re;
                throw new RuntimeException(ite.getCause());
            }
        });
    }
}
