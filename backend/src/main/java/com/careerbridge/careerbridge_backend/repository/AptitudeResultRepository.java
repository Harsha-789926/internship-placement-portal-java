
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AptitudeResultRepository extends JpaRepository<AptitudeResult, Integer> {

    Optional<AptitudeResult> findByAssignmentId(Integer assignmentId);

}
