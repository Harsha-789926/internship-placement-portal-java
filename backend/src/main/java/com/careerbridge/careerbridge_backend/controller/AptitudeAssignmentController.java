
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.AptitudeTestAssignment;
import com.careerbridge.careerbridge_backend.dto.StudentAptitudeQuestionResponse;
import com.careerbridge.careerbridge_backend.dto.RecruiterAptitudeResultResponse;
import com.careerbridge.careerbridge_backend.service.AptitudeAssignmentService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/aptitude-assignments")
@CrossOrigin(origins = "http://localhost:5173")
public class AptitudeAssignmentController {

    private final AptitudeAssignmentService aptitudeAssignmentService;

    public AptitudeAssignmentController(
            AptitudeAssignmentService aptitudeAssignmentService) {
        this.aptitudeAssignmentService = aptitudeAssignmentService;
    }

    // View all aptitude tests assigned to a student.
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getStudentAssignments(
            @PathVariable Integer studentId) {
        try {
            List<AptitudeTestAssignment> assignments =
                    aptitudeAssignmentService.getStudentAssignments(studentId);

            return ResponseEntity.ok(assignments);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to retrieve assigned aptitude tests.");
        }
    }

    // Start an assigned aptitude test.
    @PostMapping("/student/{studentId}/{assignmentId}/start")
    public ResponseEntity<?> startTest(
            @PathVariable Integer studentId,
            @PathVariable Integer assignmentId) {
        try {
            AptitudeTestAssignment assignment =
                    aptitudeAssignmentService.startTest(studentId, assignmentId);

            return ResponseEntity.ok(assignment);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to start the aptitude test.");
        }
    }

    // Get student-safe questions for an active test.
    @GetMapping("/student/{studentId}/{assignmentId}/questions")
    public ResponseEntity<?> getStudentTestQuestions(
            @PathVariable Integer studentId,
            @PathVariable Integer assignmentId) {
        try {
            List<StudentAptitudeQuestionResponse> questions =
                    aptitudeAssignmentService.getStudentTestQuestions(
                            studentId, assignmentId);

            return ResponseEntity.ok(questions);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to retrieve aptitude test questions.");
        }
    }

    // Recruiter: View assessment results for a company's job.
    @GetMapping("/recruiter/company/{companyId}/job/{jobId}/results")
    public ResponseEntity<?> getRecruiterAssessmentResults(
            @PathVariable Integer companyId,
            @PathVariable Integer jobId) {
        try {
            List<RecruiterAptitudeResultResponse> results =
                    aptitudeAssignmentService.getRecruiterAssessmentResults(
                            companyId, jobId);

            return ResponseEntity.ok(results);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to retrieve recruiter assessment results.");
        }
    }
}
