
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.AptitudeTestAssignment;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestAssignmentRepository;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Component
public class AptitudeDeadlineScheduler {

    private final AptitudeTestAssignmentRepository assignmentRepository;

    public AptitudeDeadlineScheduler(
            AptitudeTestAssignmentRepository assignmentRepository) {
        this.assignmentRepository = assignmentRepository;
    }

    // Run every minute to identify assignments past their 24-hour deadline.
    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateExpiredAssignments() {

        LocalDateTime now = LocalDateTime.now();

        List<AptitudeTestAssignment> assignments =
                assignmentRepository.findAll();

        for (AptitudeTestAssignment assignment : assignments) {

            String status = assignment.getAssignmentStatus();

            if (assignment.getExpiresAt() == null) {
                continue;
            }

            if ("Submitted".equalsIgnoreCase(status)
                    || "Deadline Crossed".equalsIgnoreCase(status)
                    || "Expired".equalsIgnoreCase(status)) {
                continue;
            }

            if (!now.isBefore(assignment.getExpiresAt())) {

                assignment.setAssignmentStatus("Deadline Crossed");

                assignmentRepository.save(assignment);
            }
        }
    }
}
