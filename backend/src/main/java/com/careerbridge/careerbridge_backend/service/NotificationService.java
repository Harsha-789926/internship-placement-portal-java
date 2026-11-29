
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.Notification;
import com.careerbridge.careerbridge_backend.repository.NotificationRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final StudentRepository studentRepository;
    private final NotificationEmailService notificationEmailService;

    public NotificationService(
            NotificationRepository notificationRepository,
            StudentRepository studentRepository,
            NotificationEmailService notificationEmailService) {

        this.notificationRepository = notificationRepository;
        this.studentRepository = studentRepository;
        this.notificationEmailService = notificationEmailService;
    }

    @Transactional
    public Notification createNotification(
            Integer studentId,
            String title,
            String message,
            String notificationType,
            Integer relatedId) {

        if (studentId == null || !studentRepository.existsById(studentId)) {
            throw new IllegalArgumentException("Student not found.");
        }

        if (title == null || title.trim().isEmpty()) {
            throw new IllegalArgumentException("Notification title is required.");
        }

        if (message == null || message.trim().isEmpty()) {
            throw new IllegalArgumentException("Notification message is required.");
        }

        if (notificationType == null || notificationType.trim().isEmpty()) {
            throw new IllegalArgumentException("Notification type is required.");
        }

        Notification notification = new Notification();

        notification.setStudentId(studentId);
        notification.setNotificationTitle(title.trim());
        notification.setMessage(message.trim());
        notification.setNotificationType(notificationType.trim());
        notification.setRelatedId(relatedId);
        notification.setIsRead(false);

        Notification savedNotification = notificationRepository.save(notification);

        studentRepository.findById(studentId).ifPresent(student ->
                notificationEmailService.sendNotificationEmail(
                        student.getEmail(),
                        savedNotification.getNotificationTitle(),
                        savedNotification.getMessage()
                )
        );

        return savedNotification;
    }

    public List<Notification> getNotificationsByStudent(Integer studentId) {

        validateStudent(studentId);

        return notificationRepository
                .findByStudentIdOrderByCreatedAtDesc(studentId);
    }

    public List<Notification> getUnreadNotifications(Integer studentId) {

        validateStudent(studentId);

        return notificationRepository
                .findByStudentIdAndIsReadFalseOrderByCreatedAtDesc(studentId);
    }

    public long getUnreadNotificationCount(Integer studentId) {

        validateStudent(studentId);

        return notificationRepository
                .countByStudentIdAndIsReadFalse(studentId);
    }

    @Transactional
    public Notification markAsRead(Integer studentId, Integer notificationId) {

        validateStudent(studentId);

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Notification not found."));

        if (!notification.getStudentId().equals(studentId)) {
            throw new IllegalArgumentException(
                    "You are not allowed to access this notification.");
        }

        notification.setIsRead(true);

        return notificationRepository.save(notification);
    }

    @Transactional
    public int markAllAsRead(Integer studentId) {

        validateStudent(studentId);

        List<Notification> notifications = notificationRepository
                .findByStudentIdAndIsReadFalseOrderByCreatedAtDesc(studentId);

        for (Notification notification : notifications) {
            notification.setIsRead(true);
        }

        notificationRepository.saveAll(notifications);

        return notifications.size();
    }

    private void validateStudent(Integer studentId) {

        if (studentId == null || !studentRepository.existsById(studentId)) {
            throw new IllegalArgumentException("Student not found.");
        }
    }
}
