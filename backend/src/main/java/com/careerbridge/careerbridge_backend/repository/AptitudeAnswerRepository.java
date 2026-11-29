
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AptitudeAnswerRepository extends JpaRepository<AptitudeAnswer, Integer> {

    List<AptitudeAnswer> findByAssignmentId(Integer assignmentId);

    Optional<AptitudeAnswer> findByAssignmentIdAndQuestionId(
            Integer assignmentId, Integer questionId
    );

}
