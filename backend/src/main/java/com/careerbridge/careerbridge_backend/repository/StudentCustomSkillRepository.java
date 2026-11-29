package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.StudentCustomSkill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentCustomSkillRepository
        extends JpaRepository<StudentCustomSkill, Integer> {

    List<StudentCustomSkill> findByStudentId(Integer studentId);

    boolean existsByStudentIdAndSkillNameIgnoreCase(
            Integer studentId,
            String skillName
    );
}