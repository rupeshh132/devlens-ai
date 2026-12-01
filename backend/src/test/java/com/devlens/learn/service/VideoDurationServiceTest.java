package com.devlens.learn.service;

import com.devlens.learn.repository.LearnContentItemRepository;
import com.devlens.learn.repository.LearnTopicRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;

@ExtendWith(MockitoExtension.class)
class VideoDurationServiceTest {

    @Mock private LearnContentItemRepository contentItemRepository;
    @Mock private LearnTopicRepository topicRepository;

    private VideoDurationService service;

    @BeforeEach
    void setUp() {
        service = new VideoDurationService(contentItemRepository, topicRepository);
    }

    @Test
    void parsesSegmentTimestampsAndHmsTokens() {
        assertEquals(145, service.extractUrlSegmentDurationSeconds("https://www.youtube.com/watch?v=u6gnjdY54rY&t=410s&end=555s"));
        assertEquals(410, service.extractUrlSegmentDurationSeconds("https://www.youtube.com/watch?v=u6gnjdY54rY&end=410s"));
        assertEquals(2700, service.extractUrlSegmentDurationSeconds("https://www.youtube.com/watch?v=abc123xyz&t=2m04s&end=47m04s"));
        assertNull(service.extractUrlSegmentDurationSeconds("https://www.youtube.com/watch?v=OZuUm42gTHc"));
    }

    @Test
    void parsesYouTubeWatchHtmlLengthSeconds() {
        String sampleHtml = "<script>var ytInitialPlayerResponse = {\"videoDetails\":{\"videoId\":\"OZuUm42gTHc\",\"lengthSeconds\":\"348\"}};</script>";
        assertEquals(348, VideoDurationService.parseYouTubeLengthSeconds(sampleHtml));
    }

    @Test
    void prefersUrlSegmentThenExplicitThenNullForDirectMedia() {
        assertEquals(145, service.resolveVideoDurationSeconds("https://www.youtube.com/watch?v=u6gnjdY54rY&t=410s&end=555s", 999));
        assertEquals(920, service.resolveVideoDurationSeconds("https://cdn.example.com/lectures/intro.mp4", 920));
    }
}
