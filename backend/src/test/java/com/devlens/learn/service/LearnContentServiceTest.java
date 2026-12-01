package com.devlens.learn.service;

import com.devlens.learn.dto.SyllabusDurationRequest;
import com.devlens.learn.dto.SyllabusTopicDurationDto;
import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LearnContentServiceTest {

    @Mock private LearnExamTypeRepository examTypeRepository;
    @Mock private LearnSubjectRepository subjectRepository;
    @Mock private LearnChapterRepository chapterRepository;
    @Mock private LearnTopicRepository topicRepository;
    @Mock private LearnContentItemRepository contentItemRepository;
    @Mock private LearnQuestionRepository questionRepository;
    @Mock private LearnContentRatingRepository contentRatingRepository;
    @Mock private VideoDurationService videoDurationService;

    @InjectMocks
    private LearnContentService learnContentService;

    @Test
    void slugTopicResolvesToDbTopicInheritsSiblingVideoAndSynthesizesChapterPdf() {
        UUID examId = UUID.randomUUID();
        UUID subjectId = UUID.randomUUID();
        UUID chapterId = UUID.randomUUID();
        UUID topic1Id = UUID.randomUUID();
        UUID topic3Id = UUID.randomUUID();

        LearnExamType exam = new LearnExamType();
        exam.setId(examId);
        exam.setName("Class 9");
        exam.setSlug("cbse-class-9");

        LearnSubject science = new LearnSubject();
        science.setId(subjectId);
        science.setExamTypeId(examId);
        science.setName("Science");

        LearnChapter cellCh = new LearnChapter();
        cellCh.setId(chapterId);
        cellCh.setSubjectId(subjectId);
        cellCh.setTitle("5. Cell - Basic Unit of Life");

        LearnTopic t1 = new LearnTopic();
        t1.setId(topic1Id);
        t1.setChapterId(chapterId);
        t1.setTitle("Prokaryotic and Eukaryotic Cells");
        t1.setOrderIndex(1);

        LearnTopic t3 = new LearnTopic();
        t3.setId(topic3Id);
        t3.setChapterId(chapterId);
        t3.setTitle("Cell Organelles");
        t3.setOrderIndex(3);

        LearnContentItem siblingVideo = new LearnContentItem();
        siblingVideo.setId(UUID.randomUUID());
        siblingVideo.setTopicId(topic1Id);
        siblingVideo.setType("VIDEO");
        siblingVideo.setTitle("Cell One-Shot Lecture");
        siblingVideo.setContentUrl("https://www.youtube.com/watch?v=2_zk9rG0k0w");

        when(examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc()).thenReturn(List.of(exam));
        when(subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examId)).thenReturn(List.of(science));
        when(chapterRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId)).thenReturn(List.of(cellCh));
        when(chapterRepository.findById(chapterId)).thenReturn(Optional.of(cellCh));
        when(topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId)).thenReturn(List.of(t1, t3));

        // Direct items empty on t3; t1 has the chapter video; neither has PDF row in DB
        when(contentItemRepository.findByTopicIdOrderByOrderIndexAsc(topic3Id)).thenReturn(List.of());
        when(contentItemRepository.findByTopicIdOrderByOrderIndexAsc(topic1Id)).thenReturn(List.of(siblingVideo));

        List<LearnContentItem> resolvedItems = learnContentService.getContentItemsByTopic(
                "c9-s5-t3",
                "Cytoplasm & Cell Organelles (Endoplasmic Reticulum, Golgi)",
                "The Fundamental Unit of Life (The Cell)",
                "Science",
                "Class 9"
        );

        assertEquals(2, resolvedItems.size());
        assertTrue(resolvedItems.stream().anyMatch(i -> "VIDEO".equals(i.getType()) && i.getContentUrl().contains("2_zk9rG0k0w")));
        assertTrue(resolvedItems.stream().anyMatch(i -> "NOTES_PDF".equals(i.getType()) && i.getContentUrl().contains("/notes-pdf")));
    }

    @Test
    void nonDbCurriculumSlugReturnsMetaPdfWithoutThrowingError() {
        when(examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc()).thenReturn(List.of());

        List<LearnContentItem> fallback = learnContentService.getContentItemsByTopic(
                "c9-h1-t1",
                "Do Bailon Ki Katha",
                "Kshitij Prose 1",
                "Hindi",
                "Class 9"
        );

        assertEquals(1, fallback.size());
        assertEquals("NOTES_PDF", fallback.get(0).getType());
        assertTrue(fallback.get(0).getContentUrl().startsWith("/api/v1/learn/content/chapters/meta-pdf?"));
    }

    @Test
    void syllabusDurationsReturnsExactDirectVideoDurationOrNoneWhenMissing() {
        UUID examId = UUID.randomUUID();
        UUID subjectId = UUID.randomUUID();
        UUID chapterId = UUID.randomUUID();
        UUID topic1Id = UUID.randomUUID();
        UUID topic2Id = UUID.randomUUID();

        LearnExamType exam = new LearnExamType();
        exam.setId(examId);
        exam.setName("Class 10");
        exam.setSlug("cbse-class-10");

        LearnSubject science = new LearnSubject();
        science.setId(subjectId);
        science.setExamTypeId(examId);
        science.setName("Science");

        LearnChapter chemCh = new LearnChapter();
        chemCh.setId(chapterId);
        chemCh.setSubjectId(subjectId);
        chemCh.setTitle("Chemical Reactions and Equations");

        LearnTopic t1 = new LearnTopic();
        t1.setId(topic1Id);
        t1.setChapterId(chapterId);
        t1.setTitle("Intro");

        LearnTopic t2 = new LearnTopic();
        t2.setId(topic2Id);
        t2.setChapterId(chapterId);
        t2.setTitle("Balancing of Chemical Reaction");

        LearnContentItem t1Video = new LearnContentItem();
        t1Video.setId(UUID.randomUUID());
        t1Video.setTopicId(topic1Id);
        t1Video.setType("VIDEO");
        t1Video.setContentUrl("https://www.youtube.com/watch?v=u6gnjdY54rY&t=10s&end=370s");
        t1Video.setDurationSeconds(360);

        when(examTypeRepository.findByIsActiveTrueOrderByDisplayOrderAsc()).thenReturn(List.of(exam));
        when(subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examId)).thenReturn(List.of(science));
        when(chapterRepository.findBySubjectIdOrderByOrderIndexAsc(subjectId)).thenReturn(List.of(chemCh));
        when(topicRepository.findByChapterIdOrderByOrderIndexAsc(chapterId)).thenReturn(List.of(t1, t2));
        when(contentItemRepository.findByTopicIdInOrderByOrderIndexAsc(anyCollection())).thenReturn(List.of(t1Video));

        SyllabusDurationRequest req = new SyllabusDurationRequest();
        req.setClassLevel("Class 10");
        req.setSubjectName("Science");
        SyllabusDurationRequest.ChapterQuery cq = new SyllabusDurationRequest.ChapterQuery();
        cq.setChapterId("c10-chem-ch1");
        cq.setChapterTitle("Chemical Reactions and Equations");
        SyllabusDurationRequest.TopicQuery q1 = new SyllabusDurationRequest.TopicQuery();
        q1.setTopicId("c10-chem-t1");
        q1.setTopicTitle("Intro");
        SyllabusDurationRequest.TopicQuery q2 = new SyllabusDurationRequest.TopicQuery();
        q2.setTopicId("c10-chem-t2");
        q2.setTopicTitle("Balancing of Chemical Reaction");
        cq.setTopics(List.of(q1, q2));
        req.setChapters(List.of(cq));

        Map<String, SyllabusTopicDurationDto> durations = learnContentService.getSyllabusTopicDurations(req);

        assertEquals(360, durations.get("c10-chem-t1").getDurationSeconds());
        assertEquals("VIDEO", durations.get("c10-chem-t1").getSource());
        assertNull(durations.get("c10-chem-t2").getDurationSeconds());
        assertEquals("NONE", durations.get("c10-chem-t2").getSource());
    }

    @Test
    @SuppressWarnings("unchecked")
    void examCurriculumIndexGroupsSubjectsAndChaptersInOrder() {
        UUID examId = UUID.randomUUID();
        UUID subId = UUID.randomUUID();
        UUID ch1Id = UUID.randomUUID();
        UUID t1Id = UUID.randomUUID();
        UUID t2Id = UUID.randomUUID();

        LearnSubject math = new LearnSubject();
        math.setId(subId);
        math.setExamTypeId(examId);
        math.setName("Mathematics");

        LearnChapter ch1 = new LearnChapter();
        ch1.setId(ch1Id);
        ch1.setSubjectId(subId);
        ch1.setOrderIndex(1);

        LearnTopic t1 = new LearnTopic();
        t1.setId(t1Id);
        t1.setChapterId(ch1Id);
        t1.setOrderIndex(1);

        LearnTopic t2 = new LearnTopic();
        t2.setId(t2Id);
        t2.setChapterId(ch1Id);
        t2.setOrderIndex(2);

        when(subjectRepository.findByExamTypeIdOrderByOrderIndexAsc(examId)).thenReturn(List.of(math));
        when(chapterRepository.findBySubjectIdInOrderByOrderIndexAsc(List.of(subId))).thenReturn(List.of(ch1));
        when(topicRepository.findByChapterIdInOrderByOrderIndexAsc(List.of(ch1Id))).thenReturn(List.of(t2, t1));

        Map<String, Object> idx = learnContentService.getExamCurriculumIndex(examId);
        Map<String, List<String>> subChapters = (Map<String, List<String>>) idx.get("subjectChapters");
        Map<String, List<String>> chTopics = (Map<String, List<String>>) idx.get("chapterTopics");

        assertEquals(List.of(ch1Id.toString()), subChapters.get(subId.toString()));
        assertEquals(List.of(t1Id.toString(), t2Id.toString()), chTopics.get(ch1Id.toString()));
    }
}
