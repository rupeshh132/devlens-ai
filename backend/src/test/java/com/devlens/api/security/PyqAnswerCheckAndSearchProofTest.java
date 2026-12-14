package com.devlens.api.security;

import com.devlens.api.service.storage.StorageService;
import com.devlens.learn.entity.LearnPyqPaper;
import com.devlens.learn.entity.LearnPyqQuestion;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnPyqPaperRepository;
import com.devlens.learn.repository.LearnPyqQuestionRepository;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.security.LearnUserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.cache.CacheManager;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PyqAnswerCheckAndSearchProofTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CacheManager cacheManager;
    @Autowired private LearnUserRepository learnUserRepository;
    @Autowired private LearnPyqPaperRepository pyqPaperRepository;
    @Autowired private LearnPyqQuestionRepository pyqQuestionRepository;

    @MockBean private JavaMailSender javaMailSender;
    @MockBean private StorageService storageService;

    private LearnUser freeUser;
    private LearnUser expiredProUser;
    private LearnUser activeProUser;

    private LearnPyqPaper freePaper;
    private LearnPyqPaper paidPaper;
    private LearnPyqQuestion freeQuestion;
    private LearnPyqQuestion paidQuestion;

    private static LearnUserPrincipal principalOf(LearnUser u) {
        return new LearnUserPrincipal(
                u.getId(),
                u.getEmail(),
                u.getFullName(),
                List.of(new SimpleGrantedAuthority("ROLE_LEARN_USER"))
        );
    }

    @BeforeEach
    void setUp() {
        cacheManager.getCacheNames().forEach(name -> {
            var cache = cacheManager.getCache(name);
            if (cache != null) cache.clear();
        });

        String suffix = UUID.randomUUID().toString().substring(0, 8);

        freeUser = new LearnUser();
        freeUser.setEmail("pyq-free-" + suffix + "@test.local");
        freeUser.setPasswordHash("hashed");
        freeUser.setFullName("Free Student");
        freeUser.setSubscriptionPlan("FREE");
        freeUser = learnUserRepository.save(freeUser);

        expiredProUser = new LearnUser();
        expiredProUser.setEmail("pyq-exp-" + suffix + "@test.local");
        expiredProUser.setPasswordHash("hashed");
        expiredProUser.setFullName("Expired Pro");
        expiredProUser.setSubscriptionPlan("PRO");
        expiredProUser.setSubscribedUntil(LocalDateTime.now().minusDays(2));
        expiredProUser = learnUserRepository.save(expiredProUser);

        activeProUser = new LearnUser();
        activeProUser.setEmail("pyq-pro-" + suffix + "@test.local");
        activeProUser.setPasswordHash("hashed");
        activeProUser.setFullName("Active Pro");
        activeProUser.setSubscriptionPlan("PRO");
        activeProUser.setSubscribedUntil(LocalDateTime.now().plusDays(30));
        activeProUser = learnUserRepository.save(activeProUser);

        freePaper = new LearnPyqPaper();
        freePaper.setTitle("R3FreeProbe-" + suffix + " Board Set");
        freePaper.setTargetClass("Class 10");
        freePaper.setSubject("Science");
        freePaper.setYear(2024);
        freePaper.setPaperType("BOARD_EXAM");
        freePaper.setPaperCode("R3F-" + suffix);
        freePaper.setFree(true);
        freePaper.setTotalQuestions(1);
        freePaper = pyqPaperRepository.save(freePaper);

        freeQuestion = new LearnPyqQuestion();
        freeQuestion.setPaperId(freePaper.getId());
        freeQuestion.setQuestionNumber(1);
        freeQuestion.setSection("A");
        freeQuestion.setMarks(1);
        freeQuestion.setTopic("Acids");
        freeQuestion.setQuestionText("FREE_BODY_ONLY_MARKER_" + suffix + " Which gas turns lime water milky?");
        freeQuestion.setOptionsJson("[\"A) O2\",\"B) CO2\"]");
        freeQuestion.setCorrectOption("B");
        freeQuestion.setModelAnswer("B) CO2");
        freeQuestion.setStepMarkingJson("[{\"step\":\"Identify CO2\",\"marks\":\"1 Mark\"}]");
        freeQuestion.setExaminerTip("Remember CaCO3 precipitate");
        freeQuestion.setCommonPitfall("Confusing CO2 with SO2");
        freeQuestion = pyqQuestionRepository.save(freeQuestion);

        paidPaper = new LearnPyqPaper();
        paidPaper.setTitle("R3PaidProbe-" + suffix + " Set");
        paidPaper.setTargetClass("Class 10");
        paidPaper.setSubject("Mathematics");
        paidPaper.setYear(2024);
        paidPaper.setPaperType("BOARD_EXAM");
        paidPaper.setPaperCode("R3P-" + suffix);
        paidPaper.setFree(false);
        paidPaper.setTotalQuestions(1);
        paidPaper = pyqPaperRepository.save(paidPaper);

        paidQuestion = new LearnPyqQuestion();
        paidQuestion.setPaperId(paidPaper.getId());
        paidQuestion.setQuestionNumber(1);
        paidQuestion.setSection("A");
        paidQuestion.setMarks(1);
        paidQuestion.setTopic("Quadratics");
        paidQuestion.setQuestionText("PAID_BODY_ONLY_MARKER_" + suffix + " Find roots.");
        paidQuestion.setOptionsJson("[\"A) 1\",\"B) 2\"]");
        paidQuestion.setCorrectOption("A");
        paidQuestion.setModelAnswer("A) 1");
        paidQuestion.setStepMarkingJson("[{\"step\":\"Factorise\",\"marks\":\"1 Mark\"}]");
        paidQuestion = pyqQuestionRepository.save(paidQuestion);
    }

    @AfterEach
    void tearDown() {
        if (freeQuestion != null) pyqQuestionRepository.deleteById(freeQuestion.getId());
        if (paidQuestion != null) pyqQuestionRepository.deleteById(paidQuestion.getId());
        if (freePaper != null) pyqPaperRepository.deleteById(freePaper.getId());
        if (paidPaper != null) pyqPaperRepository.deleteById(paidPaper.getId());
        if (freeUser != null) learnUserRepository.deleteById(freeUser.getId());
        if (expiredProUser != null) learnUserRepository.deleteById(expiredProUser.getId());
        if (activeProUser != null) learnUserRepository.deleteById(activeProUser.getId());
    }

    @Test
    void checkPaidPyqQuestion_returns403ForGuestFreeAndExpiredPro() throws Exception {
        String body = "{\"selectedOption\":\"A\"}";

        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + paidQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + paidQuestion.getId() + "/check")
                        .with(user(principalOf(freeUser)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + paidQuestion.getId() + "/check")
                        .with(user(principalOf(expiredProUser)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());
    }

    @Test
    void checkPyqQuestion_returns400OnBlankOption() throws Exception {
        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + freeQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedOption\":\"   \"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + freeQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void checkFreeAndProPyqQuestion_returns200WithFullFeedbackAndNoStore() throws Exception {
        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + freeQuestion.getId() + "/check")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedOption\":\"b\"}"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", allOf(containsString("no-store"), containsString("private"))))
                .andExpect(jsonPath("$.questionId").value(freeQuestion.getId().toString()))
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.correctOption").value("B"))
                .andExpect(jsonPath("$.modelAnswer").value("B) CO2"))
                .andExpect(jsonPath("$.stepMarking").isString())
                .andExpect(jsonPath("$.examinerTip").value("Remember CaCO3 precipitate"))
                .andExpect(jsonPath("$.commonPitfall").value("Confusing CO2 with SO2"));

        mockMvc.perform(post("/api/v1/learn/pyq/questions/" + paidQuestion.getId() + "/check")
                        .with(user(principalOf(activeProUser)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedOption\":\"B\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.correctOption").value("A"))
                .andExpect(jsonPath("$.modelAnswer").value("A) 1"));
    }

    @Test
    void searchPapers_isMetadataOnlyAndIgnoresQuestionText() throws Exception {
        // Matches paper title
        mockMvc.perform(get("/api/v1/learn/pyq")
                        .param("search", freePaper.getTitle().substring(0, 18)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(freePaper.getId().toString())));

        // Matches paperCode
        mockMvc.perform(get("/api/v1/learn/pyq")
                        .param("search", paidPaper.getPaperCode()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id", hasItem(paidPaper.getId().toString())));

        // Does NOT match text that exists only inside questionText
        String bodyOnlyMarker = paidQuestion.getQuestionText().split(" ")[0];
        mockMvc.perform(get("/api/v1/learn/pyq")
                        .param("search", bodyOnlyMarker))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void seedScriptUuidV3_matchesJavaNameUuidFromBytes() throws Exception {
        String key = "paper:class 10|science|2024|31/1/1";
        String expectedJavaUuid = UUID.nameUUIDFromBytes(key.getBytes(StandardCharsets.UTF_8)).toString();

        Path scriptPath = Path.of("scripts", "import-pyq-seeds.mjs");
        if (!Files.exists(scriptPath)) {
            scriptPath = Path.of("backend", "scripts", "import-pyq-seeds.mjs");
        }

        Process proc = new ProcessBuilder("node", scriptPath.toString(), "--test-uuid", key)
                .redirectErrorStream(true)
                .start();
        String nodeUuid;
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
            nodeUuid = reader.readLine();
        }
        int exit = proc.waitFor();
        assertEquals(0, exit, "node --test-uuid exited with non-zero status");
        assertEquals(expectedJavaUuid, nodeUuid);
    }
}
