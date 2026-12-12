package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.CareerRoadmapTask;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CareerRoadmapTaskRepository extends JpaRepository<CareerRoadmapTask, Integer> {
    List<CareerRoadmapTask> findByRoadmapIdOrderByWeekNumberAscTaskIdAsc(Integer roadmapId);
    Optional<CareerRoadmapTask> findByTaskIdAndRoadmapId(Integer taskId, Integer roadmapId);
    long countByRoadmapIdAndStatus(Integer roadmapId, String status);
}
