
package com.careerbridge.careerbridge_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.careerbridge.careerbridge_backend.entity.CareerInterest;

public interface CareerInterestRepository
        extends JpaRepository<CareerInterest, Integer> {

    List<CareerInterest> findByStudentId(Integer studentId);

    Optional<CareerInterest> findByInterestIdAndStudentId(
        Integer interestId,
        Integer studentId
    );

    boolean existsByStudentIdAndInterestNameIgnoreCase(
        Integer studentId,
        String interestName
    );
}
