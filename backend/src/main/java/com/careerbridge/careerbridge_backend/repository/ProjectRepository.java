
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Integer> {

    List<Project> findByStudentId(Integer studentId);

    Optional<Project> findByProjectIdAndStudentId(
            Integer projectId, Integer studentId
    );
}
