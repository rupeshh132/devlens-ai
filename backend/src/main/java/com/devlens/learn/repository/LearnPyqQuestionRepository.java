package com.devlens.learn.repository;

import com.devlens.learn.entity.LearnPyqQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface LearnPyqQuestionRepository extends JpaRepository<LearnPyqQuestion, UUID> {

    List<LearnPyqQuestion> findByPaperIdOrderByQuestionNumberAsc(UUID paperId);

    long countByPaperId(UUID paperId);

    void deleteByPaperId(UUID paperId);

    @org.springframework.data.jpa.repository.Query("""
            SELECT q.id FROM LearnPyqQuestion q
            JOIN LearnPyqPaper p ON q.paperId = p.id
            WHERE p.isFree = true
              AND q.correctOption IS NOT NULL AND TRIM(q.correctOption) <> ''
              AND q.optionsJson IS NOT NULL AND q.optionsJson <> '[]' AND q.optionsJson <> '{}'
            ORDER BY p.id ASC, q.questionNumber ASC
            """)
    List<UUID> findEligibleDailyFreeQuestionIds();
}
