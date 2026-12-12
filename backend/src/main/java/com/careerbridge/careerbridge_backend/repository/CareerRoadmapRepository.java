package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.CareerRoadmap;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CareerRoadmapRepository extends JpaRepository<CareerRoadmap, Integer> {
    List<CareerRoadmap> findByStudentIdOrderByCreatedAtDesc(Integer studentId);
    Optional<CareerRoadmap> findByRoadmapIdAndStudentId(Integer roadmapId, Integer studentId);
}
