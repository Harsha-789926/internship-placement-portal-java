
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.dto.AptitudeTestSubmissionRequest;
import com.careerbridge.careerbridge_backend.entity.AptitudeResult;
import com.careerbridge.careerbridge_backend.service.AptitudeSubmissionService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/aptitude-assignments")
@CrossOrigin(origins = "http://localhost:5173")
public class AptitudeSubmissionController {

    private final AptitudeSubmissionService submissionService;

    public AptitudeSubmissionController(
            AptitudeSubmissionService submissionService) {
        this.submissionService = submissionService;
    }

    // Submit aptitude test answers.
    @PostMapping("/student/{studentId}/{assignmentId}/submit")
    public ResponseEntity<?> submitTest(
            @PathVariable Integer studentId,
            @PathVariable Integer assignmentId,
            @RequestBody AptitudeTestSubmissionRequest request) {

        try {
            AptitudeResult result = submissionService.submitTest(
                    studentId,
                    assignmentId,
                    request
            );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to submit aptitude test.");
        }
    }

    // Retrieve the result of a student's aptitude test.
    @GetMapping("/student/{studentId}/{assignmentId}/result")
    public ResponseEntity<?> getStudentResult(
            @PathVariable Integer studentId,
            @PathVariable Integer assignmentId) {

        try {
            AptitudeResult result = submissionService.getStudentResult(
                    studentId,
                    assignmentId
            );

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to retrieve aptitude test result.");
        }
    }
}
