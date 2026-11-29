
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.StudentAptitudeQuestionResponse;
import com.careerbridge.careerbridge_backend.dto.RecruiterAptitudeResultResponse;

import com.careerbridge.careerbridge_backend.entity.Application;
import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import com.careerbridge.careerbridge_backend.entity.AptitudeTestAssignment;
import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import com.careerbridge.careerbridge_backend.entity.AssignmentAptitudeQuestion;
import com.careerbridge.careerbridge_backend.entity.AptitudeResult;
import com.careerbridge.careerbridge_backend.entity.Company;
import com.careerbridge.careerbridge_backend.entity.Job;
import com.careerbridge.careerbridge_backend.entity.Student;

import com.careerbridge.careerbridge_backend.repository.ApplicationRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestAssignmentRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionRepository;
import com.careerbridge.careerbridge_backend.repository.AssignmentAptitudeQuestionRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeResultRepository;
import com.careerbridge.careerbridge_backend.repository.CompanyRepository;
import com.careerbridge.careerbridge_backend.repository.JobRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AptitudeAssignmentService {

    private static final Logger logger =
            LoggerFactory.getLogger(AptitudeAssignmentService.class);

    private final ApplicationRepository applicationRepository;
    private final AptitudeTestRepository aptitudeTestRepository;
    private final AptitudeTestAssignmentRepository assignmentRepository;
    private final AptitudeQuestionRepository aptitudeQuestionRepository;
    private final AssignmentAptitudeQuestionRepository assignmentQuestionRepository;
    private final PersonalizedQuestionService personalizedQuestionService;
    private final AptitudeResultRepository aptitudeResultRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final StudentRepository studentRepository;
    private final NotificationService notificationService;

    public AptitudeAssignmentService(
            ApplicationRepository applicationRepository,
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeTestAssignmentRepository assignmentRepository,
            AptitudeQuestionRepository aptitudeQuestionRepository,
            AssignmentAptitudeQuestionRepository assignmentQuestionRepository,
            PersonalizedQuestionService personalizedQuestionService,
            AptitudeResultRepository aptitudeResultRepository,
            CompanyRepository companyRepository,
            JobRepository jobRepository,
            StudentRepository studentRepository,
            NotificationService notificationService) {

        this.applicationRepository = applicationRepository;
        this.aptitudeTestRepository = aptitudeTestRepository;
        this.assignmentRepository = assignmentRepository;
        this.aptitudeQuestionRepository = aptitudeQuestionRepository;
        this.assignmentQuestionRepository = assignmentQuestionRepository;
        this.personalizedQuestionService = personalizedQuestionService;
        this.aptitudeResultRepository = aptitudeResultRepository;
        this.companyRepository = companyRepository;
        this.jobRepository = jobRepository;
        this.studentRepository = studentRepository;
        this.notificationService = notificationService;
    }

    // Assign a published test to all existing applicants.
    @Transactional
    public int assignTestToExistingApplicants(Integer testId) {

        AptitudeTest test = aptitudeTestRepository.findById(testId)
                .orElseThrow(() ->
                        new RuntimeException("Aptitude test not found."));

        if (!"Published".equalsIgnoreCase(test.getTestStatus())) {
            throw new RuntimeException(
                    "Only published aptitude tests can be assigned.");
        }

        ensurePredefinedQuestionsAvailable(testId);

        List<Application> applications =
                applicationRepository.findByJobId(test.getJobId());

        int assignedCount = 0;

        for (Application application : applications) {

            boolean alreadyAssigned =
                    assignmentRepository
                            .findByTestIdAndApplicationId(
                                    testId,
                                    application.getApplicationId())
                            .isPresent();

            if (!alreadyAssigned) {

                AptitudeTestAssignment assignment =
                        new AptitudeTestAssignment();

                assignment.setTestId(testId);
                assignment.setApplicationId(
                        application.getApplicationId());
                assignment.setAssignmentStatus("Assigned");

                // Deadline starts when the test is assigned.
                assignment.setExpiresAt(
                        LocalDateTime.now().plusHours(24));

                assignment = assignmentRepository.save(assignment);

                generatePersonalizedQuestionsWithFallback(assignment);

                notificationService.createNotification(
                        application.getStudentId(),
                        "Aptitude Test Assigned",
                        buildNotificationMessage(test),
                        "APTITUDE_TEST",
                        testId);

                assignedCount++;
            }
        }

        return assignedCount;
    }

    // Assign a published test to a newly created application.
    @Transactional
    public boolean assignTestToNewApplication(Application application) {

        AptitudeTest test = aptitudeTestRepository
                .findByJobId(application.getJobId())
                .orElse(null);

        if (test == null ||
                !"Published".equalsIgnoreCase(test.getTestStatus())) {
            return false;
        }

        ensurePredefinedQuestionsAvailable(test.getTestId());

        boolean alreadyAssigned = assignmentRepository
                .findByTestIdAndApplicationId(
                        test.getTestId(),
                        application.getApplicationId())
                .isPresent();

        if (alreadyAssigned) {
            return false;
        }

        AptitudeTestAssignment assignment =
                new AptitudeTestAssignment();

        assignment.setTestId(test.getTestId());
        assignment.setApplicationId(application.getApplicationId());
        assignment.setAssignmentStatus("Assigned");

        // Start the 24-hour deadline immediately after application.
        assignment.setExpiresAt(
                LocalDateTime.now().plusHours(24));

        assignment = assignmentRepository.save(assignment);

        generatePersonalizedQuestionsWithFallback(assignment);

        notificationService.createNotification(
                application.getStudentId(),
                "Aptitude Test Assigned",
                buildNotificationMessage(test),
                "APTITUDE_TEST",
                test.getTestId());

        return true;
    }

    // Retrieve all aptitude-test assignments belonging to a student.
    @Transactional
    public List<AptitudeTestAssignment> getStudentAssignments(
            Integer studentId) {

        List<AptitudeTestAssignment> assignments =
                assignmentRepository.findByStudentId(studentId);

        for (AptitudeTestAssignment assignment : assignments) {
            markDeadlineCrossedIfNeeded(assignment);
        }

        return assignments;
    }

    // Start or resume an assigned test.
    @Transactional
    public AptitudeTestAssignment startTest(
            Integer studentId,
            Integer assignmentId) {

        AptitudeTestAssignment assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Test assignment not found."));

        Application application =
                applicationRepository.findById(
                        assignment.getApplicationId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Application not found."));

        if (!application.getStudentId().equals(studentId)) {
            throw new IllegalArgumentException(
                    "You are not authorized to start this test.");
        }

        AptitudeTest test =
                aptitudeTestRepository.findById(assignment.getTestId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude test not found."));

        if (!"Published".equalsIgnoreCase(test.getTestStatus())) {
            throw new IllegalArgumentException(
                    "This aptitude test is not published.");
        }

        ensurePredefinedQuestionsAvailable(assignment.getTestId());

        if ("Submitted".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "This test has already been submitted.");
        }

        if ("Deadline Crossed".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "The 24-hour deadline for this test has crossed.");
        }

        LocalDateTime now = LocalDateTime.now();

        // Check the 24-hour application-based deadline.
        if (isDeadlineCrossed(assignment)) {
            assignment.setAssignmentStatus("Deadline Crossed");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "The 24-hour deadline for this test has crossed.");
        }

        if ("Expired".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "This test assignment has expired.");
        }

        if (test.getScheduledStart() != null
                && now.isBefore(test.getScheduledStart())) {
            throw new IllegalArgumentException(
                    "The test has not started yet.");
        }

        if (test.getScheduledEnd() != null
                && now.isAfter(test.getScheduledEnd())) {

            assignment.setAssignmentStatus("Expired");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "The scheduled test window has ended.");
        }

        if (assignment.getStartedAt() == null) {

            if (!"Assigned".equalsIgnoreCase(
                    assignment.getAssignmentStatus())) {
                throw new IllegalArgumentException(
                        "This test cannot be started.");
            }

            if (test.getDurationMinutes() == null
                    || test.getDurationMinutes() <= 0) {
                throw new IllegalArgumentException(
                        "Invalid test duration.");
            }

            assignment.setStartedAt(now);
            assignment.setAssignmentStatus("In Progress");

            // Do not change expiresAt here.
            // It remains the original 24-hour deadline.

            return assignmentRepository.save(assignment);
        }

        // Check the separate test duration.
        LocalDateTime attemptDeadline =
                assignment.getStartedAt()
                        .plusMinutes(test.getDurationMinutes());

        if (!now.isBefore(attemptDeadline)) {

            assignment.setAssignmentStatus("Expired");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "Your test duration has expired.");
        }

        if (!"In Progress".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "This test cannot be resumed.");
        }

        return assignment;
    }

    // Retrieve predefined questions without exposing correct answers.
    @Transactional
    public List<StudentAptitudeQuestionResponse> getStudentTestQuestions(
            Integer studentId,
            Integer assignmentId) {

        AptitudeTestAssignment assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Test assignment not found."));

        Application application =
                applicationRepository.findById(
                        assignment.getApplicationId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Application not found."));

        if (!application.getStudentId().equals(studentId)) {
            throw new IllegalArgumentException(
                    "You are not authorized to view these questions.");
        }

        if (isDeadlineCrossed(assignment)) {
            assignment.setAssignmentStatus("Deadline Crossed");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "The 24-hour deadline for this test has crossed.");
        }

        if (!"In Progress".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "Start the test before viewing its questions.");
        }

        AptitudeTest test =
                aptitudeTestRepository.findById(assignment.getTestId())
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude test not found."));

        LocalDateTime attemptDeadline =
                assignment.getStartedAt()
                        .plusMinutes(test.getDurationMinutes());

        if (!LocalDateTime.now().isBefore(attemptDeadline)) {

            assignment.setAssignmentStatus("Expired");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "Your test duration has expired.");
        }

        // Prefer questions generated specifically for this student/application.
        List<AssignmentAptitudeQuestion> personalizedQuestions =
                assignmentQuestionRepository
                        .findByAssignmentIdOrderByQuestionNumberAsc(
                                assignmentId);

        if (!personalizedQuestions.isEmpty()) {
            return personalizedQuestions.stream().map(question -> {
                StudentAptitudeQuestionResponse response =
                        new StudentAptitudeQuestionResponse();

                // The submission API expects the ID from the assignment question table.
                response.setQuestionId(question.getAssignmentQuestionId());
                response.setQuestionNumber(question.getQuestionNumber());
                response.setCategory(question.getCategory());
                response.setDifficultyLevel(question.getDifficultyLevel());
                response.setQuestionText(question.getQuestionText());
                response.setOptionA(question.getOptionA());
                response.setOptionB(question.getOptionB());
                response.setOptionC(question.getOptionC());
                response.setOptionD(question.getOptionD());
                response.setMarks(question.getMarks());
                return response;
            }).collect(Collectors.toList());
        }

        // Keep the existing category question bank as a fallback if AI generation failed.
        List<AptitudeQuestion> fallbackQuestions =
                aptitudeQuestionRepository
                        .findByTestIdOrderByQuestionNumberAsc(
                                assignment.getTestId());

        if (fallbackQuestions.isEmpty()) {
            throw new IllegalArgumentException(
                    "No AI-generated or fallback questions are available for this test.");
        }

        return fallbackQuestions.stream().map(question -> {
            StudentAptitudeQuestionResponse response =
                    new StudentAptitudeQuestionResponse();

            response.setQuestionId(question.getQuestionId());
            response.setQuestionNumber(question.getQuestionNumber());
            response.setCategory(question.getCategory());
            response.setDifficultyLevel(question.getDifficultyLevel());
            response.setQuestionText(question.getQuestionText());
            response.setOptionA(question.getOptionA());
            response.setOptionB(question.getOptionB());
            response.setOptionC(question.getOptionC());
            response.setOptionD(question.getOptionD());
            response.setMarks(question.getMarks());
            return response;
        }).collect(Collectors.toList());
    }

    // Retrieve assessment results for a company's own job.
    @Transactional
    public List<RecruiterAptitudeResultResponse> getRecruiterAssessmentResults(
            Integer companyId,
            Integer jobId) {

        if (companyId == null || jobId == null) {
            throw new IllegalArgumentException(
                    "Company ID and Job ID are required.");
        }

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Company not found."));

        if (!"Verified".equalsIgnoreCase(
                company.getVerificationStatus())) {
            throw new IllegalArgumentException(
                    "Only verified recruiters can view assessment results.");
        }

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Job not found."));

        if (!companyId.equals(job.getCompanyId())) {
            throw new IllegalArgumentException(
                    "You are not authorized to view results for this job.");
        }

        Optional<AptitudeTest> optionalTest =
                aptitudeTestRepository.findByJobId(jobId);

        if (optionalTest.isEmpty()) {
            return new ArrayList<>();
        }

        AptitudeTest test = optionalTest.get();

        List<Application> applications =
                applicationRepository.findByJobId(jobId);

        List<RecruiterAptitudeResultResponse> responses =
                new ArrayList<>();

        for (Application application : applications) {

            Optional<AptitudeTestAssignment> optionalAssignment =
                    assignmentRepository.findByTestIdAndApplicationId(
                            test.getTestId(),
                            application.getApplicationId());

            if (optionalAssignment.isEmpty()) {
                continue;
            }

            AptitudeTestAssignment assignment =
                    optionalAssignment.get();

            markDeadlineCrossedIfNeeded(assignment);

            Student student = studentRepository.findById(
                    application.getStudentId()).orElse(null);

            if (student == null) {
                continue;
            }

            RecruiterAptitudeResultResponse response =
                    new RecruiterAptitudeResultResponse();

            response.setAssignmentId(assignment.getAssignmentId());
            response.setApplicationId(application.getApplicationId());
            response.setStudentId(student.getStudentId());
            response.setStudentName(student.getName());
            response.setStudentEmail(student.getEmail());

            response.setAssignmentStatus(
                    assignment.getAssignmentStatus());

            response.setAssignedAt(assignment.getAssignedAt());
            response.setStartedAt(assignment.getStartedAt());
            response.setSubmittedAt(assignment.getSubmittedAt());

            Optional<AptitudeResult> optionalResult =
                    aptitudeResultRepository.findByAssignmentId(
                            assignment.getAssignmentId());

            if (optionalResult.isPresent()) {

                AptitudeResult result = optionalResult.get();

                response.setResultId(result.getResultId());
                response.setTotalQuestions(result.getTotalQuestions());
                response.setAttemptedQuestions(
                        result.getAttemptedQuestions());
                response.setCorrectAnswers(result.getCorrectAnswers());
                response.setTotalMarks(result.getTotalMarks());
                response.setMarksObtained(result.getMarksObtained());
                response.setPercentage(result.getPercentage());
                response.setResultStatus(result.getResultStatus());
                response.setEvaluatedAt(result.getEvaluatedAt());

            } else {

                response.setResultStatus(
                        "Submitted".equalsIgnoreCase(
                                assignment.getAssignmentStatus())
                                ? "Pending Evaluation"
                                : "Not Submitted");
            }

            responses.add(response);
        }

        return responses;
    }

    // Generate one personalized question set for this application assignment.
    // If the AI API is unavailable, retain the existing predefined question bank as fallback.
    private void generatePersonalizedQuestionsWithFallback(
            AptitudeTestAssignment assignment) {

        try {
            int generatedCount = personalizedQuestionService.generateForAssignment(
                    assignment.getAssignmentId());

            if (generatedCount <= 0) {
                throw new IllegalStateException(
                        "The AI service did not generate any questions.");
            }

            logger.info(
                    "AI generated {} personalized questions for assignment {}.",
                    generatedCount,
                    assignment.getAssignmentId());

        } catch (RuntimeException exception) {
            List<AptitudeQuestion> fallbackQuestions =
                    aptitudeQuestionRepository
                            .findByTestIdOrderByQuestionNumberAsc(
                                    assignment.getTestId());

            if (fallbackQuestions.isEmpty()) {
                throw new IllegalStateException(
                        "AI question generation failed and no predefined fallback questions exist.",
                        exception);
            }

            logger.warn(
                    "AI question generation failed for assignment {}. "
                    + "Using {} predefined fallback questions. Cause: {}",
                    assignment.getAssignmentId(),
                    fallbackQuestions.size(),
                    exception.getMessage());
        }
    }

    // Check whether predefined questions exist for a test.
    private void ensurePredefinedQuestionsAvailable(Integer testId) {

        List<AptitudeQuestion> questions =
                aptitudeQuestionRepository
                        .findByTestIdOrderByQuestionNumberAsc(testId);

        if (questions.isEmpty()) {
            throw new IllegalArgumentException(
                    "This aptitude test has no predefined questions. Add questions to aptitude_question for test ID "
                            + testId + " before assigning or starting it.");
        }
    }

    // Check whether the 24-hour deadline has crossed.
    private boolean isDeadlineCrossed(
            AptitudeTestAssignment assignment) {

        return assignment.getExpiresAt() != null
                && !LocalDateTime.now().isBefore(
                        assignment.getExpiresAt())
                && !"Submitted".equalsIgnoreCase(
                        assignment.getAssignmentStatus());
    }

    // Update overdue assignments to Deadline Crossed.
    private void markDeadlineCrossedIfNeeded(
            AptitudeTestAssignment assignment) {

        if (isDeadlineCrossed(assignment)
                && !"Deadline Crossed".equalsIgnoreCase(
                        assignment.getAssignmentStatus())) {

            assignment.setAssignmentStatus("Deadline Crossed");
            assignmentRepository.save(assignment);
        }
    }

    private String buildNotificationMessage(AptitudeTest test) {

        StringBuilder message = new StringBuilder();

        message.append("You have been assigned the aptitude test: ")
                .append(test.getTestTitle())
                .append(".");

        if (test.getScheduledStart() != null) {

            String scheduledDate = test.getScheduledStart().format(
                    DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"));

            message.append(" Scheduled start: ")
                    .append(scheduledDate)
                    .append(".");
        }

        if (test.getDurationMinutes() != null) {
            message.append(" Duration: ")
                    .append(test.getDurationMinutes())
                    .append(" minutes.");
        }

        message.append(
                " You must complete this test within 24 hours of assignment. Please log in to CareerBridge to view your test.");

        return message.toString();
    }
}
