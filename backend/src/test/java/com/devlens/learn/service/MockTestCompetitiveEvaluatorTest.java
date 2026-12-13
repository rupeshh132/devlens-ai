package com.devlens.learn.service;

import com.devlens.learn.entity.LearnExamType;
import com.devlens.learn.entity.LearnMockTest;
import com.devlens.learn.entity.LearnQuestion;
import com.devlens.learn.entity.LearnTestAttempt;
import com.devlens.learn.entity.LearnTestQuestion;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MockTestCompetitiveEvaluatorTest {

    @Mock private LearnMockTestRepository mockTestRepository;
    @Mock private LearnTestQuestionRepository testQuestionRepository;
    @Mock private LearnQuestionRepository questionRepository;
    @Mock private LearnTestAttemptRepository attemptRepository;
    @Mock private LearnUserRepository userRepository;
    @Mock private LearnExamTypeRepository examTypeRepository;
    @Mock private LearnTopicRepository topicRepository;
    @Spy  private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private MockTestService mockTestService;

    @Test
    void jeeMainNumericalShouldAwardFourAndPenalizeMinusOne() {
        LearnMockTest test = new LearnMockTest();
        test.setNegativeMarking(new BigDecimal("1.00"));

        LearnTestQuestion tq = new LearnTestQuestion();
        tq.setMarks(4);

        LearnQuestion q = new LearnQuestion();
        q.setQuestionType("NUMERICAL");
        q.setCorrectAnswer("2.5");

        var right = mockTestService.evaluateQuestion(test, tq, q, "2.50");
        assertTrue(right.evaluatable && right.correct && !right.wrong);
        assertEquals(0, new BigDecimal("4").compareTo(right.deltaScore));

        var wrong = mockTestService.evaluateQuestion(test, tq, q, "3");
        assertTrue(wrong.evaluatable && wrong.wrong && !wrong.correct);
        assertEquals(0, new BigDecimal("-1.00").compareTo(wrong.deltaScore));

        var skipped = mockTestService.evaluateQuestion(test, tq, q, "   ");
        assertFalse(skipped.evaluatable);
        assertEquals(0, BigDecimal.ZERO.compareTo(skipped.deltaScore));
    }

    @Test
    void jeeAdvancedNumericalRangeAndZeroNegativeShouldWork() {
        LearnMockTest test = new LearnMockTest();
        test.setNegativeMarking(new BigDecimal("1.00"));

        LearnTestQuestion tq = new LearnTestQuestion();
        tq.setMarks(4);

        LearnQuestion q = new LearnQuestion();
        q.setQuestionType("NUMERICAL");
        q.setToleranceMin(new BigDecimal("2.48"));
        q.setToleranceMax(new BigDecimal("2.52"));
        q.setNegativeMarks(BigDecimal.ZERO);

        var inRange = mockTestService.evaluateQuestion(test, tq, q, "2.5");
        assertTrue(inRange.correct);
        assertEquals(0, new BigDecimal("4").compareTo(inRange.deltaScore));

        var outOfRange = mockTestService.evaluateQuestion(test, tq, q, "2.60");
        assertTrue(outOfRange.wrong);
        assertEquals(0, BigDecimal.ZERO.compareTo(outOfRange.deltaScore));
    }

    @Test
    void jeeAdvancedMsqPartialMarkingAndPenaltyShouldFollowIitRubric() {
        LearnMockTest test = new LearnMockTest();
        test.setNegativeMarking(new BigDecimal("1.00"));

        LearnTestQuestion tq = new LearnTestQuestion();
        tq.setMarks(4);

        LearnQuestion q = new LearnQuestion();
        q.setQuestionType("MSQ");
        q.setCorrectAnswer("A,C,D");
        q.setPartialMarkingRule("IIT_MSQ");
        q.setNegativeMarks(new BigDecimal("2.00"));

        var full = mockTestService.evaluateQuestion(test, tq, q, "D, A, C");
        assertTrue(full.correct && !full.partial);
        assertEquals(0, new BigDecimal("4").compareTo(full.deltaScore));

        var twoOfThree = mockTestService.evaluateQuestion(test, tq, q, "A,C");
        assertTrue(!twoOfThree.correct && twoOfThree.partial && !twoOfThree.wrong);
        assertEquals(0, new BigDecimal("2").compareTo(twoOfThree.deltaScore));

        var oneOfThree = mockTestService.evaluateQuestion(test, tq, q, "C");
        assertTrue(oneOfThree.partial);
        assertEquals(0, new BigDecimal("1").compareTo(oneOfThree.deltaScore));

        var wrongChoice = mockTestService.evaluateQuestion(test, tq, q, "A,B");
        assertTrue(wrongChoice.wrong && !wrongChoice.partial);
        assertEquals(0, new BigDecimal("-2.00").compareTo(wrongChoice.deltaScore));
    }

    @Test
    void neetStatementQuestionShouldScorePlusFourMinusOne() {
        LearnMockTest test = new LearnMockTest();
        test.setNegativeMarking(new BigDecimal("1.00"));

        LearnTestQuestion tq = new LearnTestQuestion();
        tq.setMarks(4);

        LearnQuestion q = new LearnQuestion();
        q.setQuestionType("STATEMENT");
        q.setCorrectAnswer("C");

        var pass = mockTestService.evaluateQuestion(test, tq, q, "c");
        assertTrue(pass.correct);
        assertEquals(0, new BigDecimal("4").compareTo(pass.deltaScore));

        var fail = mockTestService.evaluateQuestion(test, tq, q, "A");
        assertTrue(fail.wrong);
        assertEquals(0, new BigDecimal("-1.00").compareTo(fail.deltaScore));
    }

    @Test
    void submitTestPersistsQuestionTimingsAndReviewReturnsPerQuestionSeconds() throws Exception {
        UUID attemptId = UUID.randomUUID();
        UUID mockTestId = UUID.randomUUID();
        UUID qId = UUID.randomUUID();

        LearnMockTest test = new LearnMockTest();
        test.setId(mockTestId);
        test.setDurationMins(60);
        test.setNegativeMarking(new BigDecimal("1.00"));

        UUID studentId = UUID.randomUUID();
        LearnTestAttempt attempt = new LearnTestAttempt();
        attempt.setId(attemptId);
        attempt.setUserId(studentId);
        attempt.setMockTestId(mockTestId);
        attempt.setStatus("IN_PROGRESS");
        attempt.setStartedAt(LocalDateTime.now().minusMinutes(5));

        when(attemptRepository.findById(attemptId)).thenReturn(Optional.of(attempt));
        when(mockTestRepository.findById(mockTestId)).thenReturn(Optional.of(test));
        when(attemptRepository.save(any(LearnTestAttempt.class))).thenAnswer(inv -> inv.getArgument(0));

        mockTestService.submitTest(studentId, attemptId, Map.of(qId.toString(), "B"), Map.of(qId.toString(), 42));
        assertNotNull(attempt.getQuestionTimesJson());
        assertTrue(attempt.getQuestionTimesJson().contains("42"));

        LearnTestQuestion tq = new LearnTestQuestion();
        tq.setMockTestId(mockTestId);
        tq.setQuestionId(qId);
        tq.setMarks(4);

        LearnQuestion q = new LearnQuestion();
        q.setId(qId);
        q.setQuestionType("MCQ");
        q.setCorrectAnswer("A");
        q.setQuestionText("Q1 text");

        when(testQuestionRepository.findByMockTestIdOrderByOrderIndexAsc(mockTestId)).thenReturn(List.of(tq));
        when(questionRepository.findAllById(List.of(qId))).thenReturn(List.of(q));

        Map<String, Object> review = mockTestService.getAttemptReview(studentId, attemptId);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> revQuestions = (List<Map<String, Object>>) review.get("questions");
        assertEquals(1, revQuestions.size());
        assertEquals(42, revQuestions.get(0).get("timeSpentSeconds"));
    }

    @Test
    void customPracticeCreatesPrivateTrackDrillAndEnforcesIsolationAndFreeQuota() {
        UUID studentId = UUID.randomUUID();
        UUID otherStudentId = UUID.randomUUID();
        UUID examTypeId = UUID.randomUUID();
        UUID sourceTestId = UUID.randomUUID();
        UUID customTestId = UUID.randomUUID();

        LearnUser student = new LearnUser();
        student.setId(studentId);
        student.setExamGoal("JEE Mains");
        student.setSubscriptionPlan("FREE");

        LearnUser otherStudent = new LearnUser();
        otherStudent.setId(otherStudentId);
        otherStudent.setExamGoal("JEE Mains");
        otherStudent.setSubscriptionPlan("FREE");

        LearnExamType examType = new LearnExamType();
        examType.setId(examTypeId);
        examType.setName("JEE Mains");
        examType.setSlug("jee-mains");

        LearnMockTest sourceTest = new LearnMockTest();
        sourceTest.setId(sourceTestId);
        sourceTest.setExamTypeId(examTypeId);
        sourceTest.setTitle("JEE Mains Full Test 1");
        sourceTest.setSubject("Physics");
        sourceTest.setClassLevel("JEE Mains");

        List<LearnQuestion> poolQuestions = new ArrayList<>();
        List<LearnTestQuestion> sourceLinks = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            UUID qId = UUID.randomUUID();
            LearnQuestion q = new LearnQuestion();
            q.setId(qId);
            q.setSubject("Physics");
            q.setChapter("Electrostatics");
            q.setDifficulty("MEDIUM");
            q.setQuestionType("MCQ");
            q.setQuestionText("Electrostatics Q" + i);
            q.setMarks(4);
            poolQuestions.add(q);

            LearnTestQuestion link = new LearnTestQuestion();
            link.setMockTestId(sourceTestId);
            link.setQuestionId(qId);
            link.setMarks(4);
            link.setSubjectLabel("Physics");
            sourceLinks.add(link);
        }

        when(userRepository.findById(studentId)).thenReturn(Optional.of(student));
        when(userRepository.findById(otherStudentId)).thenReturn(Optional.of(otherStudent));
        when(examTypeRepository.findBySlug("jee-mains")).thenReturn(Optional.of(examType));
        when(mockTestRepository.findByExamTypeIdIn(Set.of(examTypeId))).thenReturn(List.of(sourceTest));
        when(testQuestionRepository.findByMockTestIdIn(Set.of(sourceTestId))).thenReturn(sourceLinks);
        when(questionRepository.findAllById(any())).thenReturn(poolQuestions);
        when(mockTestRepository.countByCreatedByUserIdAndTestTypeIgnoreCaseAndCreatedAtAfter(eq(studentId), eq("CUSTOM_DRILL"), any()))
                .thenReturn(0L);
        when(mockTestRepository.save(any(LearnMockTest.class))).thenAnswer(inv -> {
            LearnMockTest t = inv.getArgument(0);
            if (t.getId() == null) t.setId(customTestId);
            return t;
        });

        Map<String, Object> created = mockTestService.createCustomPracticeTest(
                studentId,
                Map.of(
                        "subjects", List.of("Physics"),
                        "chapters", List.of("Electrostatics"),
                        "difficulty", "MEDIUM",
                        "questionCount", 5,
                        "durationMins", 15
                )
        );

        assertEquals(customTestId, created.get("testId"));
        assertEquals(5, created.get("questionCount"));
        assertEquals(20, created.get("totalMarks"));
        verify(testQuestionRepository).saveAll(argThat(iterable -> {
            int cnt = 0;
            for (LearnTestQuestion ignored : iterable) cnt++;
            return cnt == 5;
        }));

        // Owner isolation checks
        LearnMockTest privateDrill = new LearnMockTest();
        privateDrill.setId(customTestId);
        privateDrill.setExamTypeId(examTypeId);
        privateDrill.setTitle("Custom Drill (JEE Mains): Electrostatics (5 Qs)");
        privateDrill.setTestType("CUSTOM_DRILL");
        privateDrill.setCreatedByUserId(studentId);
        privateDrill.setFree(true);

        when(mockTestRepository.findByExamTypeIdIn(Set.of(examTypeId))).thenReturn(List.of(sourceTest, privateDrill));
        when(attemptRepository.findByUserIdOrderByStartedAtDesc(otherStudentId)).thenReturn(List.of());
        var otherList = mockTestService.getMyTests(otherStudentId);
        assertEquals(1, otherList.size());
        assertEquals(sourceTestId, otherList.get(0).getId());

        when(mockTestRepository.findById(customTestId)).thenReturn(Optional.of(privateDrill));
        assertThrows(ResponseStatusException.class, () -> mockTestService.startTest(otherStudentId, customTestId));
        assertThrows(ResponseStatusException.class, () -> mockTestService.getTestDetails(customTestId, otherStudentId));

        // Free tier 1/day quota check
        when(mockTestRepository.countByCreatedByUserIdAndTestTypeIgnoreCaseAndCreatedAtAfter(eq(studentId), eq("CUSTOM_DRILL"), any()))
                .thenReturn(1L);
        IllegalStateException quotaEx = assertThrows(IllegalStateException.class, () ->
                mockTestService.createCustomPracticeTest(studentId, Map.of("questionCount", 5))
        );
        assertEquals("FREE_CUSTOM_DRILL_LIMIT_REACHED", quotaEx.getMessage());
    }
}
