
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import com.careerbridge.careerbridge_backend.service.AptitudeTestService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/aptitude-tests")
@CrossOrigin(origins = "http://localhost:5173")
public class AptitudeTestController {

    private final AptitudeTestService aptitudeTestService;

    public AptitudeTestController(
            AptitudeTestService aptitudeTestService) {

        this.aptitudeTestService = aptitudeTestService;
    }

    // ==========================================
    // CREATE APTITUDE TEST
    // ==========================================

    @PostMapping
    public ResponseEntity<?> createTest(
            @RequestBody AptitudeTest aptitudeTest) {

        try {

            AptitudeTest createdTest =
                    aptitudeTestService.createTest(aptitudeTest);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body(createdTest);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to create aptitude test: "
                            + e.getMessage());
        }
    }

    // ==========================================
    // GET ALL APTITUDE TESTS
    // ==========================================

    @GetMapping
    public ResponseEntity<List<AptitudeTest>> getAllTests() {

        return ResponseEntity.ok(
                aptitudeTestService.getAllTests());
    }

    // ==========================================
    // GET TEST BY ID
    // ==========================================

    @GetMapping("/{testId}")
    public ResponseEntity<?> getTestById(
            @PathVariable Integer testId) {

        return aptitudeTestService.getTestById(testId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body("Aptitude test not found."));
    }

    // ==========================================
    // GET TEST BY JOB ID
    // ==========================================

    @GetMapping("/job/{jobId}")
    public ResponseEntity<?> getTestByJobId(
            @PathVariable Integer jobId) {

        return aptitudeTestService.getTestByJobId(jobId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() ->
                        ResponseEntity
                                .status(HttpStatus.NOT_FOUND)
                                .body("No aptitude test found for this job."));
    }

    // ==========================================
    // UPDATE DRAFT TEST
    // ==========================================

    @PutMapping("/{testId}")
    public ResponseEntity<?> updateTest(
            @PathVariable Integer testId,
            @RequestBody AptitudeTest updatedTest) {

        try {

            AptitudeTest result =
                    aptitudeTestService.updateTest(
                            testId,
                            updatedTest);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to update aptitude test: "
                            + e.getMessage());
        }
    }

    // ==========================================
    // PUBLISH / UPDATE TEST STATUS
    // ==========================================

    @PutMapping("/{testId}/status")
    public ResponseEntity<?> updateTestStatus(
            @PathVariable Integer testId,
            @RequestParam String status) {

        try {

            AptitudeTest result =
                    aptitudeTestService.updateTestStatus(
                            testId,
                            status);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to update test status: "
                            + e.getMessage());
        }
    }

    // ==========================================
    // DELETE DRAFT TEST
    // ==========================================

    @DeleteMapping("/{testId}")
    public ResponseEntity<?> deleteTest(
            @PathVariable Integer testId) {

        try {

            aptitudeTestService.deleteTest(testId);

            return ResponseEntity.ok(
                    "Aptitude test deleted successfully.");

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());

        } catch (Exception e) {

            return ResponseEntity
                    .status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to delete aptitude test: "
                            + e.getMessage());
        }
    }
}
