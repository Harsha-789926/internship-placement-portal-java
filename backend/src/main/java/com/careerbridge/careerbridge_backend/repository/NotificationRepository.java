
package com.careerbridge.careerbridge_backend.repository;

import com.careerbridge.careerbridge_backend.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Integer> {

    List<Notification> findByStudentIdOrderByCreatedAtDesc(Integer studentId);

    List<Notification> findByStudentIdAndIsReadFalseOrderByCreatedAtDesc(
            Integer studentId
    );

    long countByStudentIdAndIsReadFalse(Integer studentId);

}
