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

    // Existing Student endpoints retained.
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Notification>> getStudentNotifications(@PathVariable Integer studentId) {
        return ResponseEntity.ok(notificationService.getNotificationsByStudent(studentId));
    }

    @GetMapping("/student/{studentId}/unread")
    public ResponseEntity<List<Notification>> getStudentUnread(@PathVariable Integer studentId) {
        return ResponseEntity.ok(notificationService.getUnreadNotifications(studentId));
    }

    @GetMapping("/student/{studentId}/unread-count")
    public ResponseEntity<Map<String, Long>> getStudentUnreadCount(@PathVariable Integer studentId) {
        return ResponseEntity.ok(Map.of("unreadCount", notificationService.getUnreadNotificationCount(studentId)));
    }

    @PutMapping("/student/{studentId}/{notificationId}/read")
    public ResponseEntity<Notification> markStudentRead(@PathVariable Integer studentId,
                                                         @PathVariable Integer notificationId) {
        return ResponseEntity.ok(notificationService.markAsRead("STUDENT", studentId, notificationId));
    }

    @PutMapping("/student/{studentId}/read-all")
    public ResponseEntity<Map<String, Integer>> markStudentAllRead(@PathVariable Integer studentId) {
        return ResponseEntity.ok(Map.of("updatedCount",
                notificationService.markAllAsRead("STUDENT", studentId)));
    }

    // Shared Recruiter/Admin endpoints.
    @GetMapping("/{role}/{recipientId}")
    public ResponseEntity<List<Notification>> getRoleNotifications(
            @PathVariable String role, @PathVariable Integer recipientId) {
        return ResponseEntity.ok(notificationService.getNotifications(role, recipientId));
    }

    @GetMapping("/{role}/{recipientId}/unread-count")
    public ResponseEntity<Map<String, Long>> getRoleUnreadCount(
            @PathVariable String role, @PathVariable Integer recipientId) {
        return ResponseEntity.ok(Map.of("unreadCount",
                notificationService.getUnreadCount(role, recipientId)));
    }

    @PutMapping("/{role}/{recipientId}/{notificationId}/read")
    public ResponseEntity<Notification> markRoleRead(
            @PathVariable String role, @PathVariable Integer recipientId,
            @PathVariable Integer notificationId) {
        return ResponseEntity.ok(notificationService.markAsRead(role, recipientId, notificationId));
    }

    @PutMapping("/{role}/{recipientId}/read-all")
    public ResponseEntity<Map<String, Integer>> markRoleAllRead(
            @PathVariable String role, @PathVariable Integer recipientId) {
        return ResponseEntity.ok(Map.of("updatedCount",
                notificationService.markAllAsRead(role, recipientId)));
    }
}
