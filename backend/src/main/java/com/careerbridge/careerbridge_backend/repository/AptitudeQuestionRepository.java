package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AptitudeQuestionRepository
        extends JpaRepository<AptitudeQuestion, Integer> {

    List<AptitudeQuestion> findByTestIdOrderByQuestionNumberAsc(
            Integer testId);

    void deleteByTestId(Integer testId);
}