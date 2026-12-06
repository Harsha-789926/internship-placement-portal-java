package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    // Existing Student queries retained for compatibility.
    List<Notification> findByStudentIdOrderByCreatedAtDesc(Integer studentId);
    List<Notification> findByStudentIdAndIsReadFalseOrderByCreatedAtDesc(Integer studentId);
    long countByStudentIdAndIsReadFalse(Integer studentId);

    // Shared role-based queries for Student, Recruiter and Admin.
    List<Notification> findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc(
            String recipientRole, Integer recipientId);
    List<Notification> findByRecipientRoleAndRecipientIdAndIsReadFalseOrderByCreatedAtDesc(
            String recipientRole, Integer recipientId);
    long countByRecipientRoleAndRecipientIdAndIsReadFalse(
            String recipientRole, Integer recipientId);
}
