
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.Interview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InterviewRepository extends JpaRepository<Interview, Integer> {

    List<Interview> findByStudentIdOrderByInterviewDateTimeAsc(
            Integer studentId
    );

    List<Interview> findByApplicationIdOrderByRoundNumberAsc(
            Integer applicationId
    );

    List<Interview> findByJobIdOrderByInterviewDateTimeAsc(
            Integer jobId
    );

    Optional<Interview> findFirstByApplicationIdOrderByRoundNumberDesc(
            Integer applicationId
    );

    Integer countByApplicationId(Integer applicationId);

    List<Interview> findByJobIdInOrderByInterviewDateTimeAsc(List<Integer> jobIds);
}
