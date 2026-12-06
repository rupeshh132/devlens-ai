package com.devlens.api.controller;

import com.devlens.api.dto.UpdateProfileRequestDto;
import com.devlens.api.dto.UserResponse;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.mapper.UserMapper;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.service.UserService;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserProfileUpdateTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private UserMapper userMapper;
    @Mock
    private PasswordEncoder passwordEncoder;

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void validationAllowsBlankPasswordAndRejectsTooShortPassword() {
        UpdateProfileRequestDto nameOnly = new UpdateProfileRequestDto();
        nameOnly.setFirstName("Rupesh");
        nameOnly.setLastName("Kumar");
        nameOnly.setNewPassword("");

        Set<ConstraintViolation<UpdateProfileRequestDto>> violationsNameOnly = validator.validate(nameOnly);
        assertTrue(violationsNameOnly.isEmpty());

        UpdateProfileRequestDto shortPass = new UpdateProfileRequestDto();
        shortPass.setNewPassword("12345");
        Set<ConstraintViolation<UpdateProfileRequestDto>> violationsShortPass = validator.validate(shortPass);
        assertFalse(violationsShortPass.isEmpty());

        UpdateProfileRequestDto passOnly = new UpdateProfileRequestDto();
        passOnly.setNewPassword("StrongPass123!");
        assertTrue(validator.validate(passOnly).isEmpty());
    }

    @Test
    void updateProfileUpdatesNameWithoutTouchingPasswordAndPasswordWithoutTouchingName() {
        UserService userService = new UserService(userRepository, userMapper, passwordEncoder);
        UUID userId = UUID.randomUUID();

        User user = new User();
        user.setId(userId);
        user.setEmail("vrupesh132@gmail.com");
        user.setFirstName("OldFirst");
        user.setLastName("OldLast");
        user.setPassword("hashed_old");
        user.setRole(UserRole.ADMIN);
        user.setStatus(UserStatus.ACTIVE);

        when(userRepository.findByIdAndStatusNot(userId, UserStatus.DELETED)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(userMapper.toResponse(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            return UserResponse.builder()
                    .id(u.getId())
                    .email(u.getEmail())
                    .firstName(u.getFirstName())
                    .lastName(u.getLastName())
                    .role(u.getRole())
                    .build();
        });

        UpdateProfileRequestDto nameReq = new UpdateProfileRequestDto();
        nameReq.setFirstName("Rupesh");
        nameReq.setLastName("Vishwakarma");

        UserResponse nameRes = userService.updateProfile(userId, nameReq);
        assertEquals("Rupesh", nameRes.getFirstName());
        assertEquals("Vishwakarma", nameRes.getLastName());
        assertEquals("hashed_old", user.getPassword());

        UpdateProfileRequestDto passReq = new UpdateProfileRequestDto();
        passReq.setNewPassword("NewSecret99");
        when(passwordEncoder.encode("NewSecret99")).thenReturn("hashed_new");

        UserResponse passRes = userService.updateProfile(userId, passReq);
        assertEquals("Rupesh", passRes.getFirstName());
        assertEquals("hashed_new", user.getPassword());
    }
}
