package com.careerbridge.careerbridge_backend.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class NotificationEmailService {

    private static final Logger logger =
            LoggerFactory.getLogger(NotificationEmailService.class);

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${careerbridge.mail.enabled:false}")
    private boolean emailEnabled;

    public NotificationEmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendNotificationEmail(String recipient, String title, String message) {
        logger.info("EMAIL SERVICE CALLED. Enabled: {}, Username configured: {}, Recipient: {}",
        emailEnabled,
        mailUsername != null && !mailUsername.isBlank(),
        recipient);
        if (!emailEnabled || mailUsername == null || mailUsername.isBlank()
                || mailPassword == null || mailPassword.isBlank()) {
            logger.info("Notification email skipped because SMTP is not configured.");
            return;
        }

        if (recipient == null || recipient.isBlank()) {
            logger.warn("Notification email skipped because student email is missing.");
            return;
        }

        try {
            SimpleMailMessage email = new SimpleMailMessage();
            email.setFrom(mailUsername);
            email.setTo(recipient);
            email.setSubject("CareerBridge: " + title);
            email.setText(
                    "Hello,\n\n" + message
                    + "\n\nSign in to CareerBridge to view your notification."
                    + "\n\nRegards,\nCareerBridge Team"
            );
            mailSender.send(email);
        } catch (Exception exception) {
            // Email failure must never prevent the in-app notification from being saved.
            logger.error("Unable to send CareerBridge notification email to {}", recipient, exception);
        }
    }
}
