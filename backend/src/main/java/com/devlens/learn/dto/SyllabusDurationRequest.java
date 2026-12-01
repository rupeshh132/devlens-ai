package com.devlens.learn.dto;

import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class SyllabusDurationRequest {
    private String classLevel;
    private String subjectName;
    private List<ChapterQuery> chapters = new ArrayList<>();

    @Data
    public static class ChapterQuery {
        private String chapterId;
        private String chapterTitle;
        private List<TopicQuery> topics = new ArrayList<>();
    }

    @Data
    public static class TopicQuery {
        private String topicId;
        private String topicTitle;
    }
}
