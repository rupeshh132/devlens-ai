package com.devlens.learn.service;

import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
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
}
