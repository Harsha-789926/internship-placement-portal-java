package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.Notification;
import com.careerbridge.careerbridge_backend.repository.NotificationRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;
import com.careerbridge.careerbridge_backend.repository.CompanyRepository;
import com.careerbridge.careerbridge_backend.repository.AdminRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final StudentRepository studentRepository;
    private final CompanyRepository companyRepository;
    private final AdminRepository adminRepository;
    private final NotificationEmailService notificationEmailService;

    public NotificationService(
            NotificationRepository notificationRepository,
            StudentRepository studentRepository,
            CompanyRepository companyRepository,
            AdminRepository adminRepository,
            NotificationEmailService notificationEmailService) {
        this.notificationRepository = notificationRepository;
        this.studentRepository = studentRepository;
        this.companyRepository = companyRepository;
        this.adminRepository = adminRepository;
        this.notificationEmailService = notificationEmailService;
    }

    // Existing Student API: kept so all current Student notification events continue working.
    @Transactional
    public Notification createNotification(Integer studentId, String title, String message,
                                           String notificationType, Integer relatedId) {
        if (studentId == null || !studentRepository.existsById(studentId)) {
            throw new IllegalArgumentException("Student not found.");
        }
        Notification notification = buildNotification(
                "STUDENT", studentId, studentId, title, message, notificationType, relatedId);
        studentRepository.findById(studentId).ifPresent(student ->
                notificationEmailService.sendNotificationEmail(
                        student.getEmail(), notification.getNotificationTitle(), notification.getMessage()));
        return notification;
    }

    // Create a notification for one Recruiter (company account).
    @Transactional
    public Notification createRecruiterNotification(Integer companyId, String title, String message,
                                                     String type, Integer relatedId) {
        if (companyId == null) throw new IllegalArgumentException("Recruiter company ID is required.");
        var company = companyRepository.findById(companyId)
                .orElseThrow(() -> new IllegalArgumentException("Recruiter company not found."));
        Notification notification = buildNotification(
                "RECRUITER", companyId, null, title, message, type, relatedId);
        notificationEmailService.sendNotificationEmail(
                company.getEmail(), notification.getNotificationTitle(), notification.getMessage());
        return notification;
    }

    // Send the same platform notification to every registered Admin.
    @Transactional
    public int notifyAllAdmins(String title, String message, String type, Integer relatedId) {
        var admins = adminRepository.findAll();
        for (var admin : admins) {
            Notification notification = buildNotification(
                    "ADMIN", admin.getAdminId(), null, title, message, type, relatedId);
            notificationEmailService.sendNotificationEmail(
                    admin.getEmail(), notification.getNotificationTitle(), notification.getMessage());
        }
        return admins.size();
    }

    private Notification buildNotification(String role, Integer recipientId, Integer studentId,
                                           String title, String message, String type, Integer relatedId) {
        if (title == null || title.isBlank()) throw new IllegalArgumentException("Notification title is required.");
        if (message == null || message.isBlank()) throw new IllegalArgumentException("Notification message is required.");
        if (type == null || type.isBlank()) throw new IllegalArgumentException("Notification type is required.");

        Notification n = new Notification();
        n.setRecipientRole(role);
        n.setRecipientId(recipientId);
        n.setStudentId(studentId);
        n.setNotificationTitle(title.trim());
        n.setMessage(message.trim());
        n.setNotificationType(type.trim());
        n.setRelatedId(relatedId);
        n.setIsRead(false);
        return notificationRepository.save(n);
    }

    public List<Notification> getNotificationsByStudent(Integer studentId) {
        validateStudent(studentId);
        return notificationRepository.findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc("STUDENT", studentId);
    }

    public List<Notification> getUnreadNotifications(Integer studentId) {
        validateStudent(studentId);
        return notificationRepository.findByRecipientRoleAndRecipientIdAndIsReadFalseOrderByCreatedAtDesc("STUDENT", studentId);
    }

    public long getUnreadNotificationCount(Integer studentId) {
        validateStudent(studentId);
        return notificationRepository.countByRecipientRoleAndRecipientIdAndIsReadFalse("STUDENT", studentId);
    }

    public List<Notification> getNotifications(String role, Integer recipientId) {
        validateRecipient(role, recipientId);
        return notificationRepository.findByRecipientRoleAndRecipientIdOrderByCreatedAtDesc(role, recipientId);
    }

    public long getUnreadCount(String role, Integer recipientId) {
        validateRecipient(role, recipientId);
        return notificationRepository.countByRecipientRoleAndRecipientIdAndIsReadFalse(role, recipientId);
    }

    @Transactional
    public Notification markAsRead(String role, Integer recipientId, Integer notificationId) {
        validateRecipient(role, recipientId);
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found."));
        if (!role.equals(n.getRecipientRole()) || !recipientId.equals(n.getRecipientId())) {
            throw new IllegalArgumentException("You are not allowed to access this notification.");
        }
        n.setIsRead(true);
        return notificationRepository.save(n);
    }

    @Transactional
    public int markAllAsRead(String role, Integer recipientId) {
        validateRecipient(role, recipientId);
        List<Notification> unread = notificationRepository
                .findByRecipientRoleAndRecipientIdAndIsReadFalseOrderByCreatedAtDesc(role, recipientId);
        unread.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(unread);
        return unread.size();
    }

    private void validateRecipient(String role, Integer recipientId) {
        if (role == null || recipientId == null) throw new IllegalArgumentException("Recipient role and ID are required.");
        String normalized = role.trim().toUpperCase(Locale.ROOT);
        if ("STUDENT".equals(normalized)) validateStudent(recipientId);
        else if ("RECRUITER".equals(normalized)) {
            if (!companyRepository.existsById(recipientId)) throw new IllegalArgumentException("Recruiter not found.");
        } else if ("ADMIN".equals(normalized)) {
            if (!adminRepository.existsById(recipientId)) throw new IllegalArgumentException("Admin not found.");
        } else throw new IllegalArgumentException("Unsupported notification role.");
    }

    private void validateStudent(Integer studentId) {
        if (studentId == null || !studentRepository.existsById(studentId)) {
            throw new IllegalArgumentException("Student not found.");
        }
    }
}
