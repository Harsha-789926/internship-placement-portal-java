
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AssignmentAptitudeQuestion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AssignmentAptitudeQuestionRepository
        extends JpaRepository<AssignmentAptitudeQuestion, Integer> {

    List<AssignmentAptitudeQuestion>
    findByAssignmentIdOrderByQuestionNumberAsc(Integer assignmentId);

    void deleteByAssignmentId(Integer assignmentId);

    boolean existsByAssignmentId(Integer assignmentId);
}
