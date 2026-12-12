package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.dto.CreateCareerRoadmapRequest;
import com.careerbridge.careerbridge_backend.dto.UpdateCareerRoadmapTaskRequest;
import com.careerbridge.careerbridge_backend.service.CareerHubService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/career-hub")
public class CareerHubController {

    private final CareerHubService careerHubService;

    public CareerHubController(CareerHubService careerHubService) {
        this.careerHubService = careerHubService;
    }

    @PostMapping(
            value = "/students/{studentId}/resume-analysis",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> analyzeResume(
            @PathVariable Integer studentId,
            @RequestParam("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(careerHubService.analyzeResume(studentId, file));
        } catch (IllegalArgumentException exception) {
            return error(HttpStatus.BAD_REQUEST, exception.getMessage());
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        } catch (IllegalStateException exception) {
            return error(HttpStatus.BAD_GATEWAY, exception.getMessage());
        }
    }

    @GetMapping("/students/{studentId}/resume-analysis")
    public ResponseEntity<?> getResumeAnalyses(@PathVariable Integer studentId) {
        try {
            return ResponseEntity.ok(careerHubService.getResumeAnalyses(studentId));
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        }
    }

    @PostMapping("/students/{studentId}/roadmaps")
    public ResponseEntity<?> createRoadmap(
            @PathVariable Integer studentId,
            @RequestBody CreateCareerRoadmapRequest request) {
        try {
            return ResponseEntity.ok(careerHubService.createRoadmap(studentId, request));
        } catch (IllegalArgumentException exception) {
            return error(HttpStatus.BAD_REQUEST, exception.getMessage());
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        } catch (IllegalStateException exception) {
            return error(HttpStatus.BAD_GATEWAY, exception.getMessage());
        }
    }

    @GetMapping("/students/{studentId}/roadmaps")
    public ResponseEntity<?> getRoadmaps(@PathVariable Integer studentId) {
        try {
            return ResponseEntity.ok(careerHubService.getRoadmaps(studentId));
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        }
    }

    @GetMapping("/students/{studentId}/roadmaps/{roadmapId}")
    public ResponseEntity<?> getRoadmap(
            @PathVariable Integer studentId,
            @PathVariable Integer roadmapId) {
        try {
            return ResponseEntity.ok(careerHubService.getRoadmap(studentId, roadmapId));
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        }
    }

    @PatchMapping("/students/{studentId}/tasks/{taskId}")
    public ResponseEntity<?> updateTask(
            @PathVariable Integer studentId,
            @PathVariable Integer taskId,
            @RequestBody UpdateCareerRoadmapTaskRequest request) {
        try {
            return ResponseEntity.ok(careerHubService.updateTask(
                    studentId, taskId, request == null ? null : request.completed()));
        } catch (IllegalArgumentException exception) {
            return error(HttpStatus.BAD_REQUEST, exception.getMessage());
        } catch (NoSuchElementException exception) {
            return error(HttpStatus.NOT_FOUND, exception.getMessage());
        }
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus status, String message) {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("message", message == null ? "Request failed." : message);
        return ResponseEntity.status(status).body(body);
    }
}
