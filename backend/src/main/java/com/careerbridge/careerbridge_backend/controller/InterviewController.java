
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.Interview;
import com.careerbridge.careerbridge_backend.dto.BulkInterviewScheduleRequest;
import com.careerbridge.careerbridge_backend.service.InterviewService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/interviews")
@CrossOrigin(origins = "*")
public class InterviewController {

    private final InterviewService interviewService;

    public InterviewController(InterviewService interviewService) {
        this.interviewService = interviewService;
    }

    // Recruiter: Schedule an interview
    @PostMapping("/schedule")
    public ResponseEntity<?> scheduleInterview(
            @RequestBody Map<String, Object> request) {

        try {
            Integer applicationId =
                    Integer.valueOf(request.get("applicationId").toString());

            Integer recruiterCompanyId =
                    Integer.valueOf(request.get("recruiterCompanyId").toString());

            String roundName = request.get("roundName").toString();

            LocalDateTime startTime =
                    LocalDateTime.parse(request.get("startTime").toString());

            LocalDateTime endTime =
                    LocalDateTime.parse(request.get("endTime").toString());

            String interviewMode =
                    request.get("interviewMode").toString();

            String meetingLink =
                    request.get("meetingLink") == null
                            ? null : request.get("meetingLink").toString();

            String location =
                    request.get("location") == null
                            ? null : request.get("location").toString();

            String instructions =
                    request.get("instructions") == null
                            ? null : request.get("instructions").toString();

            Interview interview = interviewService.scheduleInterview(
                    applicationId,
                    recruiterCompanyId,
                    roundName,
                    startTime,
                    endTime,
                    interviewMode,
                    meetingLink,
                    location,
                    instructions
            );

            return ResponseEntity.ok(interview);

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage() == null
                            ? "Invalid request" : e.getMessage()));
        }
    }

    // Recruiter: Get shortlisted applications across selected jobs.
    @GetMapping("/shortlisted")
    public ResponseEntity<?> getShortlistedApplications(
            @RequestParam Integer recruiterCompanyId,
            @RequestParam List<Integer> jobIds) {
        try {
            return ResponseEntity.ok(interviewService.getShortlistedApplications(recruiterCompanyId, jobIds));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error",
                    e.getMessage() == null ? "Invalid request" : e.getMessage()));
        }
    }

    // Recruiter: Bulk schedule with automatically allocated time slots.
    @PostMapping("/bulk-schedule")
    public ResponseEntity<?> bulkSchedule(@RequestBody BulkInterviewScheduleRequest request) {
        try {
            return ResponseEntity.ok(interviewService.bulkScheduleInterviews(request));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error",
                    e.getMessage() == null ? "Invalid request" : e.getMessage()));
        }
    }

    // Student: View personal interviews
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Interview>> getStudentInterviews(
            @PathVariable Integer studentId) {

        return ResponseEntity.ok(
                interviewService.getStudentInterviews(studentId));
    }

    // Recruiter: View interviews for a job
    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<Interview>> getJobInterviews(
            @PathVariable Integer jobId) {

        return ResponseEntity.ok(
                interviewService.getJobInterviews(jobId));
    }

    // Recruiter: View all rounds for an application
    @GetMapping("/application/{applicationId}")
    public ResponseEntity<List<Interview>> getApplicationInterviews(
            @PathVariable Integer applicationId) {

        return ResponseEntity.ok(
                interviewService.getApplicationInterviews(applicationId));
    }

    // Recruiter: Update interview result
    @PutMapping("/{interviewId}/result")
    public ResponseEntity<?> updateResult(
            @PathVariable Integer interviewId,
            @RequestBody Map<String, String> request) {

        try {
            Integer recruiterCompanyId =
                    Integer.valueOf(request.get("recruiterCompanyId"));

            String result = request.get("result");

            Interview interview = interviewService.updateInterviewResult(
                    interviewId,
                    recruiterCompanyId,
                    result
            );

            return ResponseEntity.ok(interview);

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage() == null
                            ? "Invalid request" : e.getMessage()));
        }
    }

    // Recruiter: Cancel interview
    @PutMapping("/{interviewId}/cancel")
    public ResponseEntity<?> cancelInterview(
            @PathVariable Integer interviewId,
            @RequestBody Map<String, Integer> request) {

        try {
            Integer recruiterCompanyId =
                    request.get("recruiterCompanyId");

            Interview interview = interviewService.cancelInterview(
                    interviewId,
                    recruiterCompanyId
            );

            return ResponseEntity.ok(interview);

        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage() == null
                            ? "Invalid request" : e.getMessage()));
        }
    }
}
