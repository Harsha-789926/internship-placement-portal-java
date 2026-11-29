
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.AptitudeAnswerRequest;
import com.careerbridge.careerbridge_backend.dto.AptitudeTestSubmissionRequest;

import com.careerbridge.careerbridge_backend.entity.Application;
import com.careerbridge.careerbridge_backend.entity.AptitudeAnswer;
import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import com.careerbridge.careerbridge_backend.entity.AssignmentAptitudeQuestion;
import com.careerbridge.careerbridge_backend.entity.AptitudeResult;
import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import com.careerbridge.careerbridge_backend.entity.AptitudeTestAssignment;

import com.careerbridge.careerbridge_backend.repository.ApplicationRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeAnswerRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionRepository;
import com.careerbridge.careerbridge_backend.repository.AssignmentAptitudeQuestionRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeResultRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestAssignmentRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class AptitudeSubmissionService {

    private static final BigDecimal PASS_PERCENTAGE =
            new BigDecimal("70.00");

    private final ApplicationRepository applicationRepository;
    private final AptitudeTestAssignmentRepository assignmentRepository;
    private final AptitudeTestRepository aptitudeTestRepository;
    private final AptitudeQuestionRepository questionRepository;
    private final AssignmentAptitudeQuestionRepository assignmentQuestionRepository;
    private final AptitudeAnswerRepository answerRepository;
    private final AptitudeResultRepository resultRepository;
    private final NotificationService notificationService;

    public AptitudeSubmissionService(
            ApplicationRepository applicationRepository,
            AptitudeTestAssignmentRepository assignmentRepository,
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeQuestionRepository questionRepository,
            AssignmentAptitudeQuestionRepository assignmentQuestionRepository,
            AptitudeAnswerRepository answerRepository,
            AptitudeResultRepository resultRepository,
            NotificationService notificationService) {

        this.applicationRepository = applicationRepository;
        this.assignmentRepository = assignmentRepository;
        this.aptitudeTestRepository = aptitudeTestRepository;
        this.questionRepository = questionRepository;
        this.assignmentQuestionRepository = assignmentQuestionRepository;
        this.answerRepository = answerRepository;
        this.resultRepository = resultRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public AptitudeResult submitTest(
            Integer studentId,
            Integer assignmentId,
            AptitudeTestSubmissionRequest request) {

        if (studentId == null || assignmentId == null) {
            throw new IllegalArgumentException(
                    "Student ID and assignment ID are required.");
        }

        if (request == null || request.getAnswers() == null) {
            throw new IllegalArgumentException(
                    "Submission answers are required.");
        }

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
                    "You are not authorized to submit this test.");
        }

        if ("Submitted".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "This test has already been submitted.");
        }

        if ("Deadline Crossed".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "The 24-hour deadline has crossed. Submission is not allowed.");
        }

        if (!"In Progress".equalsIgnoreCase(
                assignment.getAssignmentStatus())) {
            throw new IllegalArgumentException(
                    "You must start the test before submitting.");
        }

        LocalDateTime now = LocalDateTime.now();

        // Check the 24-hour assignment deadline.
        if (assignment.getExpiresAt() == null
                || !now.isBefore(assignment.getExpiresAt())) {

            assignment.setAssignmentStatus("Deadline Crossed");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "The 24-hour deadline has crossed. Submission is not allowed.");
        }

        // Retrieve test configuration.
        AptitudeTest test = aptitudeTestRepository
                .findById(assignment.getTestId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Aptitude test not found."));

        // Check the separate test duration.
        if (assignment.getStartedAt() == null
                || test.getDurationMinutes() == null
                || test.getDurationMinutes() <= 0) {

            throw new IllegalArgumentException(
                    "Test start time or duration is missing or invalid.");
        }

        LocalDateTime testDeadline =
                assignment.getStartedAt()
                        .plusMinutes(test.getDurationMinutes());

        if (!now.isBefore(testDeadline)) {

            assignment.setAssignmentStatus("Expired");
            assignmentRepository.save(assignment);

            throw new IllegalArgumentException(
                    "Your test duration has expired. Submission is not allowed.");
        }

        // Get personalized questions, if available.
        List<AssignmentAptitudeQuestion> personalizedQuestions =
                assignmentQuestionRepository
                        .findByAssignmentIdOrderByQuestionNumberAsc(
                                assignmentId);

        List<AptitudeQuestion> legacyQuestions = null;

        boolean isPersonalized = !personalizedQuestions.isEmpty();

        if (!isPersonalized) {

            legacyQuestions =
                    questionRepository.findByTestIdOrderByQuestionNumberAsc(
                            assignment.getTestId());

            if (legacyQuestions.isEmpty()) {
                throw new IllegalArgumentException(
                        "No questions are available for this test.");
            }
        }

        // Validate submitted question IDs.
        Set<Integer> validQuestionIds = new HashSet<>();

        if (isPersonalized) {

            for (AssignmentAptitudeQuestion question : personalizedQuestions) {
                validQuestionIds.add(
                        question.getAssignmentQuestionId());
            }

        } else {

            for (AptitudeQuestion question : legacyQuestions) {
                validQuestionIds.add(question.getQuestionId());
            }
        }

        Set<Integer> submittedQuestionIds = new HashSet<>();

        for (AptitudeAnswerRequest answerRequest : request.getAnswers()) {

            if (answerRequest == null
                    || answerRequest.getQuestionId() == null) {

                throw new IllegalArgumentException(
                        "Every submitted answer must contain a question ID.");
            }

            Integer questionId = answerRequest.getQuestionId();

            if (!validQuestionIds.contains(questionId)) {
                throw new IllegalArgumentException(
                        "Invalid question ID: " + questionId);
            }

            if (!submittedQuestionIds.add(questionId)) {
                throw new IllegalArgumentException(
                        "Duplicate answer submitted for question ID: "
                                + questionId);
            }

            String selectedAnswer = answerRequest.getSelectedAnswer();

            if (selectedAnswer != null
                    && !selectedAnswer.trim().isEmpty()
                    && !selectedAnswer.trim().toUpperCase()
                            .matches("[ABCD]")) {

                throw new IllegalArgumentException(
                        "Selected answer must be A, B, C, or D.");
            }
        }

        // Calculate results.
        int attemptedQuestions = 0;
        int correctAnswers = 0;
        int totalMarks = 0;
        int marksObtained = 0;

        if (isPersonalized) {

            for (AssignmentAptitudeQuestion question : personalizedQuestions) {

                Integer questionId = question.getAssignmentQuestionId();

                String selectedAnswer =
                        findSelectedAnswer(request, questionId);

                int questionMarks = question.getMarks() == null
                        ? 0 : question.getMarks();

                totalMarks += questionMarks;

                boolean isCorrect = false;
                int marksAwarded = 0;

                if (selectedAnswer != null) {

                    attemptedQuestions++;

                    isCorrect = selectedAnswer.equalsIgnoreCase(
                            question.getCorrectAnswer());

                    if (isCorrect) {
                        correctAnswers++;
                        marksAwarded = questionMarks;
                        marksObtained += questionMarks;
                    }
                }

                saveAnswer(
                        assignmentId,
                        questionId,
                        selectedAnswer,
                        isCorrect,
                        marksAwarded,
                        now);
            }

        } else {

            for (AptitudeQuestion question : legacyQuestions) {

                Integer questionId = question.getQuestionId();

                String selectedAnswer =
                        findSelectedAnswer(request, questionId);

                int questionMarks = question.getMarks() == null
                        ? 0 : question.getMarks();

                totalMarks += questionMarks;

                boolean isCorrect = false;
                int marksAwarded = 0;

                if (selectedAnswer != null) {

                    attemptedQuestions++;

                    isCorrect = selectedAnswer.equalsIgnoreCase(
                            question.getCorrectAnswer());

                    if (isCorrect) {
                        correctAnswers++;
                        marksAwarded = questionMarks;
                        marksObtained += questionMarks;
                    }
                }

                saveAnswer(
                        assignmentId,
                        questionId,
                        selectedAnswer,
                        isCorrect,
                        marksAwarded,
                        now);
            }
        }

        int totalQuestions = isPersonalized
                ? personalizedQuestions.size()
                : legacyQuestions.size();

        BigDecimal percentage = BigDecimal.ZERO;

        if (totalMarks > 0) {

            percentage = BigDecimal.valueOf(marksObtained)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(
                            BigDecimal.valueOf(totalMarks),
                            2,
                            RoundingMode.HALF_UP);
        }

        // 70% or above means Passed.
        boolean passed =
                percentage.compareTo(PASS_PERCENTAGE) >= 0;

        // Save aptitude result.
        AptitudeResult result = new AptitudeResult();

        result.setAssignmentId(assignmentId);
        result.setTotalQuestions(totalQuestions);
        result.setAttemptedQuestions(attemptedQuestions);
        result.setCorrectAnswers(correctAnswers);
        result.setTotalMarks(totalMarks);

        result.setMarksObtained(
                BigDecimal.valueOf(marksObtained)
                        .setScale(2, RoundingMode.HALF_UP));

        result.setPercentage(percentage);
        result.setResultStatus(passed ? "Passed" : "Failed");

        AptitudeResult savedResult = resultRepository.save(result);

        // Mark assignment as submitted.
        assignment.setAssignmentStatus("Submitted");
        assignment.setSubmittedAt(now);
        assignmentRepository.save(assignment);

        // Automatically update application decision.
        // Do not overwrite an application already marked Selected.
        if (!"Selected".equalsIgnoreCase(application.getStatus())) {

            if (passed) {
                application.setStatus("Shortlisted");
            } else {
                application.setStatus("Rejected");
            }

            applicationRepository.save(application);
        }

        // Notify student about the result.
        String notificationTitle;
        String notificationMessage;

        if (passed) {

            notificationTitle = "Aptitude test passed";

            notificationMessage =
                    "Congratulations! You scored " + percentage
                    + "%. You have been automatically shortlisted for this job.";

        } else {

            notificationTitle = "Aptitude test result";

            notificationMessage =
                    "Your aptitude test score is " + percentage
                    + "%. You need at least 70% to be shortlisted. "
                    + "Your application has been rejected.";
        }

        notificationService.createNotification(
                studentId,
                notificationTitle,
                notificationMessage,
                "APTITUDE_RESULT",
                assignmentId);

        return savedResult;
    }

    private String findSelectedAnswer(
            AptitudeTestSubmissionRequest request,
            Integer questionId) {

        for (AptitudeAnswerRequest answerRequest : request.getAnswers()) {

            if (questionId.equals(answerRequest.getQuestionId())) {

                String selectedAnswer =
                        answerRequest.getSelectedAnswer();

                if (selectedAnswer == null
                        || selectedAnswer.trim().isEmpty()) {
                    return null;
                }

                return selectedAnswer.trim().toUpperCase();
            }
        }

        return null;
    }

    private void saveAnswer(
            Integer assignmentId,
            Integer questionId,
            String selectedAnswer,
            boolean isCorrect,
            int marksAwarded,
            LocalDateTime now) {

        AptitudeAnswer answer = new AptitudeAnswer();

        answer.setAssignmentId(assignmentId);
        answer.setQuestionId(questionId);
        answer.setSelectedAnswer(selectedAnswer);

        answer.setIsCorrect(
                selectedAnswer == null ? null : isCorrect);

        answer.setMarksAwarded(marksAwarded);
        answer.setAnsweredAt(now);

        answerRepository.save(answer);
    }

    @Transactional(readOnly = true)
    public AptitudeResult getStudentResult(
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
                    "You are not authorized to view this result.");
        }

        return resultRepository.findByAssignmentId(assignmentId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Test result is not available yet."));
    }
}
