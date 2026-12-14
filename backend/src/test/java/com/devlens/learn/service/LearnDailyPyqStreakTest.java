package com.devlens.learn.service;

import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.entity.LearnXpLog;
import com.devlens.learn.repository.LearnLeaderboardWinnerRepository;
import com.devlens.learn.repository.LearnStudySessionRepository;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.repository.LearnXpLogRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LearnDailyPyqStreakTest {

    @Mock private LearnUserRepository userRepository;
    @Mock private LearnXpLogRepository xpLogRepository;
    @Mock private LearnLeaderboardWinnerRepository winnerRepository;
    @Mock private LearnStudySessionRepository studySessionRepository;

    @Test
    void reportsDailyPyqSolvedTodayFalseWhenOnlyMockTestLogsExist() {
        UUID userId = UUID.randomUUID();
        LearnUser user = new LearnUser();
        user.setId(userId);
        user.setFullName("Harsh");
        user.setTotalXp(71);
        user.setReferralCode("HARSH7778");

        LearnXpLog mockTestLog = new LearnXpLog();
        mockTestLog.setUserId(userId);
        mockTestLog.setActivityType(LearnXpLog.ActivityType.MOCK_TEST);
        mockTestLog.setPointsAwarded(50);
        mockTestLog.setCreatedAt(LocalDateTime.now());

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(userRepository.findByReferredBy(userId)).thenReturn(List.of());
        when(xpLogRepository.findByUserId(userId)).thenReturn(List.of(mockTestLog));
        when(xpLogRepository.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(mockTestLog));
        when(studySessionRepository.findByUserId(userId)).thenReturn(List.of());

        LeaderboardService service = new LeaderboardService(
                userRepository, xpLogRepository, winnerRepository, studySessionRepository,
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnPyqQuestionRepository.class),
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnDailyChallengeRepository.class),
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnDailyChallengeClaimRepository.class));

        LocalDate today = LocalDate.now();
        Map<String, Object> res = service.getMyRankForMonth(userId, today.getMonthValue(), today.getYear());

        assertEquals(false, res.get("dailyPyqSolvedToday"));
        assertEquals(0, res.get("dailyPyqStreak"));
        assertEquals(0, res.get("dailyPyqTotalSolved"));
    }

    @Test
    void computesConsecutiveDailyPyqStreakFromDatabaseLogs() {
        UUID userId = UUID.randomUUID();
        LearnUser user = new LearnUser();
        user.setId(userId);
        user.setFullName("Harsh");
        user.setTotalXp(121);
        user.setReferralCode("HARSH7778");

        LearnXpLog todayLog = new LearnXpLog();
        todayLog.setUserId(userId);
        todayLog.setActivityType(LearnXpLog.ActivityType.DAILY_PYQ);
        todayLog.setPointsAwarded(50);
        todayLog.setCreatedAt(LocalDateTime.now());

        LearnXpLog yesterdayLog = new LearnXpLog();
        yesterdayLog.setUserId(userId);
        yesterdayLog.setActivityType(LearnXpLog.ActivityType.DAILY_PYQ);
        yesterdayLog.setPointsAwarded(25);
        yesterdayLog.setCreatedAt(LocalDateTime.now().minusDays(1));

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(userRepository.findByReferredBy(userId)).thenReturn(List.of());
        when(xpLogRepository.findByUserId(userId)).thenReturn(List.of(todayLog, yesterdayLog));
        when(xpLogRepository.findByUserIdOrderByCreatedAtDesc(userId)).thenReturn(List.of(todayLog, yesterdayLog));
        when(studySessionRepository.findByUserId(userId)).thenReturn(List.of());

        LeaderboardService service = new LeaderboardService(
                userRepository, xpLogRepository, winnerRepository, studySessionRepository,
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnPyqQuestionRepository.class),
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnDailyChallengeRepository.class),
                org.mockito.Mockito.mock(com.devlens.learn.repository.LearnDailyChallengeClaimRepository.class));

        LocalDate today = LocalDate.now();
        Map<String, Object> res = service.getMyRankForMonth(userId, today.getMonthValue(), today.getYear());

        assertEquals(true, res.get("dailyPyqSolvedToday"));
        assertEquals(2, res.get("dailyPyqStreak"));
        assertEquals(2, res.get("dailyPyqTotalSolved"));
    }
}
