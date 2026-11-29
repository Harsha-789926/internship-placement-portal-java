
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.dto.JobRequest;
import com.careerbridge.careerbridge_backend.dto.JobResponse;
import com.careerbridge.careerbridge_backend.service.JobService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/api/jobs")
public class JobController {

    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    // CREATE JOB
    @PostMapping
    public ResponseEntity<JobResponse> createJob(
            @Valid @RequestBody JobRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(jobService.createJob(request));
    }

    // GET ALL JOBS
    @GetMapping
    public ResponseEntity<List<JobResponse>> getAllJobs() {

        return ResponseEntity.ok(jobService.getAllJobs());
    }

    // GET JOB BY ID
    @GetMapping("/{jobId}")
    public ResponseEntity<JobResponse> getJobById(
            @PathVariable Integer jobId) {

        return ResponseEntity.ok(jobService.getJobById(jobId));
    }

    // GET JOBS BY COMPANY
    @GetMapping("/company/{companyId}")
    public ResponseEntity<List<JobResponse>> getJobsByCompany(
            @PathVariable Integer companyId) {

        return ResponseEntity.ok(
                jobService.getJobsByCompany(companyId)
        );
    }

    // UPDATE JOB
    @PutMapping("/{jobId}")
    public ResponseEntity<JobResponse> updateJob(
            @PathVariable Integer jobId,
            @Valid @RequestBody JobRequest request) {

        return ResponseEntity.ok(
                jobService.updateJob(jobId, request)
        );
    }

    // DELETE JOB
    @DeleteMapping("/{jobId}")
    public ResponseEntity<String> deleteJob(
            @PathVariable Integer jobId) {

        jobService.deleteJob(jobId);

        return ResponseEntity.ok("Job deleted successfully");
    }

    // GENERATE MISSING APTITUDE TESTS FOR EXISTING JOBS
    @PostMapping("/generate-missing-aptitude-tests")
    public ResponseEntity<String> generateMissingAptitudeTests() {

        int count =
                jobService.generateMissingAptitudeTestsForExistingJobs();

        return ResponseEntity.ok(
                count + " missing aptitude tests generated successfully."
        );
    }
}
