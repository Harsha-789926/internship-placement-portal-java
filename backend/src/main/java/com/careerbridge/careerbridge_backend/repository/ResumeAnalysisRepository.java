package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ResumeAnalysisRepository extends JpaRepository<ResumeAnalysis, Integer> {
    List<ResumeAnalysis> findByStudentIdOrderByCreatedAtDesc(Integer studentId);
}
