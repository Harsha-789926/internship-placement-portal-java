
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;

import com.careerbridge.careerbridge_backend.repository.AptitudeTestRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AptitudeTestService {

    private final AptitudeTestRepository aptitudeTestRepository;
    private final AptitudeQuestionRepository aptitudeQuestionRepository;
    private final AptitudeAssignmentService aptitudeAssignmentService;

    public AptitudeTestService(
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeQuestionRepository aptitudeQuestionRepository,
            AptitudeAssignmentService aptitudeAssignmentService) {

        this.aptitudeTestRepository = aptitudeTestRepository;
        this.aptitudeQuestionRepository = aptitudeQuestionRepository;
        this.aptitudeAssignmentService = aptitudeAssignmentService;
    }

    // ==========================================
    // CREATE TEST AND AUTOMATICALLY ADD QUESTIONS
    // ==========================================

    @Transactional
    public AptitudeTest createTest(AptitudeTest aptitudeTest) {

        if (aptitudeTest.getJobId() == null) {
            throw new IllegalArgumentException(
                    "Job ID is required.");
        }

        if (aptitudeTest.getTestTitle() == null
                || aptitudeTest.getTestTitle().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Test title is required.");
        }

        if (aptitudeTest.getDurationMinutes() == null
                || aptitudeTest.getDurationMinutes() <= 0) {

            throw new IllegalArgumentException(
                    "Valid test duration is required.");
        }

        if (aptitudeTest.getTotalQuestions() == null
                || aptitudeTest.getTotalQuestions() <= 0) {

            throw new IllegalArgumentException(
                    "Valid total question count is required.");
        }

        if (aptitudeTest.getTotalMarks() == null
                || aptitudeTest.getTotalMarks()
                < aptitudeTest.getTotalQuestions()) {

            throw new IllegalArgumentException(
                    "Total marks must be at least equal to total questions.");
        }

        if (aptitudeTestRepository
                .findByJobId(aptitudeTest.getJobId())
                .isPresent()) {

            throw new IllegalArgumentException(
                    "An aptitude test already exists for this job.");
        }

        /*
         * STEP 1:
         * Retrieve all existing predefined questions.
         */

        List<AptitudeQuestion> allQuestions =
                aptitudeQuestionRepository.findAll();

        /*
         * STEP 2:
         * Remove duplicate questions.
         *
         * The same 20 questions were copied into multiple
         * existing tests. We need only one copy of each
         * unique question for the reusable question bank.
         */

        Map<String, AptitudeQuestion> uniqueQuestions =
                new LinkedHashMap<>();

        for (AptitudeQuestion question : allQuestions) {

            String questionText = question.getQuestionText();

            if (questionText != null) {

                uniqueQuestions.putIfAbsent(
                        questionText.trim().toLowerCase(),
                        question
                );
            }
        }

        List<AptitudeQuestion> questionBank =
                new ArrayList<>(uniqueQuestions.values());

        /*
         * STEP 3:
         * Check whether enough predefined questions exist.
         */

        int requestedQuestions =
                aptitudeTest.getTotalQuestions();

        if (questionBank.size() < requestedQuestions) {

            throw new IllegalArgumentException(
                    "Not enough predefined questions available. "
                    + "Available: " + questionBank.size()
                    + ", Required: " + requestedQuestions);
        }

        /*
         * STEP 4:
         * Save the test first to generate its test ID.
         */

        aptitudeTest.setTestStatus("Draft");

        AptitudeTest savedTest =
                aptitudeTestRepository.save(aptitudeTest);

        Integer newTestId = savedTest.getTestId();

        /*
         * STEP 5:
         * Copy predefined questions into the new test.
         */

        List<AptitudeQuestion> questionsToSave =
                new ArrayList<>();

        for (int i = 0; i < requestedQuestions; i++) {

            AptitudeQuestion source =
                    questionBank.get(i);

            AptitudeQuestion question =
                    new AptitudeQuestion();

            // New test ID
            question.setTestId(newTestId);

            // Question numbering starts from 1
            question.setQuestionNumber(i + 1);

            // Copy predefined question details
            question.setCategory(source.getCategory());

            question.setDifficultyLevel(
                    source.getDifficultyLevel());

            question.setQuestionText(
                    source.getQuestionText());

            question.setOptionA(source.getOptionA());

            question.setOptionB(source.getOptionB());

            question.setOptionC(source.getOptionC());

            question.setOptionD(source.getOptionD());

            question.setCorrectAnswer(
                    source.getCorrectAnswer());

            question.setMarks(source.getMarks());

            question.setExplanation(
                    source.getExplanation());

            questionsToSave.add(question);
        }

        /*
         * STEP 6:
         * Save all copied questions.
         */

        aptitudeQuestionRepository.saveAll(questionsToSave);

        return savedTest;
    }

    // ==========================================
    // GET TEST BY ID
    // ==========================================

    @Transactional(readOnly = true)
    public Optional<AptitudeTest> getTestById(Integer testId) {

        return aptitudeTestRepository.findById(testId);
    }

    // ==========================================
    // GET TEST BY JOB ID
    // ==========================================

    @Transactional(readOnly = true)
    public Optional<AptitudeTest> getTestByJobId(Integer jobId) {

        return aptitudeTestRepository.findByJobId(jobId);
    }

    // ==========================================
    // GET ALL TESTS
    // ==========================================

    @Transactional(readOnly = true)
    public List<AptitudeTest> getAllTests() {

        return aptitudeTestRepository.findAll();
    }

    // ==========================================
    // UPDATE TEST
    // ==========================================

    @Transactional
    public AptitudeTest updateTest(
            Integer testId,
            AptitudeTest updatedTest) {

        AptitudeTest existingTest =
                aptitudeTestRepository.findById(testId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude test not found."));

        if (!"Draft".equalsIgnoreCase(
                existingTest.getTestStatus())) {

            throw new IllegalArgumentException(
                    "Only draft tests can be edited.");
        }

        if (updatedTest.getTestTitle() == null
                || updatedTest.getTestTitle().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Test title is required.");
        }

        if (updatedTest.getDurationMinutes() == null
                || updatedTest.getDurationMinutes() <= 0) {

            throw new IllegalArgumentException(
                    "Valid test duration is required.");
        }

        if (updatedTest.getTotalQuestions() == null
                || updatedTest.getTotalQuestions() <= 0) {

            throw new IllegalArgumentException(
                    "Valid question count is required.");
        }

        if (updatedTest.getTotalMarks() == null
                || updatedTest.getTotalMarks()
                < updatedTest.getTotalQuestions()) {

            throw new IllegalArgumentException(
                    "Total marks must be at least equal to total questions.");
        }

        /*
         * Do not allow the configured question count
         * to differ from the actual copied questions.
         */

        List<AptitudeQuestion> existingQuestions =
                aptitudeQuestionRepository
                        .findByTestIdOrderByQuestionNumberAsc(testId);

        if (updatedTest.getTotalQuestions()
                != existingQuestions.size()) {

            throw new IllegalArgumentException(
                    "The question count cannot be changed. "
                    + existingQuestions.size()
                    + " predefined questions are already assigned.");
        }

        existingTest.setTestTitle(
                updatedTest.getTestTitle());

        existingTest.setInstructions(
                updatedTest.getInstructions());

        existingTest.setDifficultyLevel(
                updatedTest.getDifficultyLevel());

        existingTest.setDurationMinutes(
                updatedTest.getDurationMinutes());

        existingTest.setTotalQuestions(
                updatedTest.getTotalQuestions());

        existingTest.setTotalMarks(
                updatedTest.getTotalMarks());

        existingTest.setScheduledStart(
                updatedTest.getScheduledStart());

        existingTest.setScheduledEnd(
                updatedTest.getScheduledEnd());

        return aptitudeTestRepository.save(existingTest);
    }

    // ==========================================
    // PUBLISH / UPDATE TEST STATUS
    // ==========================================

    @Transactional
    public AptitudeTest updateTestStatus(
            Integer testId,
            String status) {

        AptitudeTest existingTest =
                aptitudeTestRepository.findById(testId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude test not found."));

        if (status == null || status.trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "Test status is required.");
        }

        if ("Published".equalsIgnoreCase(status.trim())) {

            List<AptitudeQuestion> questions =
                    aptitudeQuestionRepository
                            .findByTestIdOrderByQuestionNumberAsc(testId);

            if (existingTest.getTotalQuestions() == null
                    || existingTest.getTotalQuestions()
                    != questions.size()) {

                throw new IllegalArgumentException(
                        "Predefined question count does not match "
                        + "the configured test question count.");
            }

            if (questions.isEmpty()) {

                throw new IllegalArgumentException(
                        "This test has no predefined questions.");
            }

            if (existingTest.getDurationMinutes() == null
                    || existingTest.getDurationMinutes() <= 0) {

                throw new IllegalArgumentException(
                        "Valid test duration is required.");
            }

            if (existingTest.getTotalMarks() == null
                    || existingTest.getTotalMarks()
                    < existingTest.getTotalQuestions()) {

                throw new IllegalArgumentException(
                        "Invalid total marks.");
            }

            existingTest.setTestStatus("Published");

            AptitudeTest savedTest =
                    aptitudeTestRepository.save(existingTest);

            /*
             * Assign test to students who have already
             * applied for this job.
             */

            aptitudeAssignmentService
                    .assignTestToExistingApplicants(testId);

            return savedTest;
        }

        existingTest.setTestStatus(status.trim());

        return aptitudeTestRepository.save(existingTest);
    }

    // ==========================================
    // DELETE UNPUBLISHED TEST
    // ==========================================

    @Transactional
    public void deleteTest(Integer testId) {

        AptitudeTest existingTest =
                aptitudeTestRepository.findById(testId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Aptitude test not found."));

        if ("Published".equalsIgnoreCase(
                existingTest.getTestStatus())) {

            throw new IllegalArgumentException(
                    "A published aptitude test cannot be deleted.");
        }

        /*
         * Delete questions first because they reference
         * the aptitude test ID.
         */

        aptitudeQuestionRepository.deleteByTestId(testId);

        aptitudeTestRepository.delete(existingTest);
    }
}
