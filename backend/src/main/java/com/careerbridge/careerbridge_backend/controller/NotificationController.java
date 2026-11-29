
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.Notification;
import com.careerbridge.careerbridge_backend.service.NotificationService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    // Get all notifications for a student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Notification>> getNotifications(
            @PathVariable Integer studentId) {

        return ResponseEntity.ok(
                notificationService.getNotificationsByStudent(studentId)
        );
    }

    // Get unread notifications
    @GetMapping("/student/{studentId}/unread")
    public ResponseEntity<List<Notification>> getUnreadNotifications(
            @PathVariable Integer studentId) {

        return ResponseEntity.ok(
                notificationService.getUnreadNotifications(studentId)
        );
    }

    // Get unread notification count
    @GetMapping("/student/{studentId}/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @PathVariable Integer studentId) {

        long count =
                notificationService.getUnreadNotificationCount(studentId);

        return ResponseEntity.ok(
                Map.of("unreadCount", count)
        );
    }

    // Mark one notification as read
    @PutMapping("/student/{studentId}/{notificationId}/read")
    public ResponseEntity<Notification> markAsRead(
            @PathVariable Integer studentId,
            @PathVariable Integer notificationId) {

        return ResponseEntity.ok(
                notificationService.markAsRead(studentId, notificationId)
        );
    }

    // Mark all notifications as read
    @PutMapping("/student/{studentId}/read-all")
    public ResponseEntity<Map<String, Integer>> markAllAsRead(
            @PathVariable Integer studentId) {

        int updatedCount =
                notificationService.markAllAsRead(studentId);

        return ResponseEntity.ok(
                Map.of("updatedCount", updatedCount)
        );
    }
}
