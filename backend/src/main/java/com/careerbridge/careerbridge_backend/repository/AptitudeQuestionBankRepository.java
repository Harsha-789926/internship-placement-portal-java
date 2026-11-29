
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeQuestionBank;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AptitudeQuestionBankRepository
        extends JpaRepository<AptitudeQuestionBank, Integer> {

    List<AptitudeQuestionBank> findByCategoryIgnoreCase(String category);

    long countByCategoryIgnoreCase(String category);
}
