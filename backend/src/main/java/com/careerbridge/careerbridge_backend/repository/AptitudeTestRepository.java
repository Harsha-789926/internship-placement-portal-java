
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AptitudeTestRepository extends JpaRepository<AptitudeTest, Integer> {

    Optional<AptitudeTest> findByJobId(Integer jobId);

}
