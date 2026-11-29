
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.AptitudeTestAssignment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AptitudeTestAssignmentRepository
        extends JpaRepository<AptitudeTestAssignment, Integer> {

    List<AptitudeTestAssignment> findByTestId(Integer testId);

    List<AptitudeTestAssignment> findByApplicationId(Integer applicationId);

    Optional<AptitudeTestAssignment> findByTestIdAndApplicationId(
            Integer testId,
            Integer applicationId
    );

    // Find all aptitude-test assignments belonging to a student.
    // Student is connected through the application table.
    @Query("SELECT a FROM AptitudeTestAssignment a " +
           "JOIN Application app ON app.applicationId = a.applicationId " +
           "WHERE app.studentId = :studentId " +
           "ORDER BY a.assignedAt DESC")
    List<AptitudeTestAssignment> findByStudentId(
            @Param("studentId") Integer studentId
    );
}
