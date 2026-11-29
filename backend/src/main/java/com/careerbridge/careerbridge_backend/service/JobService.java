
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.JobRequest;
import com.careerbridge.careerbridge_backend.dto.JobResponse;
import com.careerbridge.careerbridge_backend.entity.Job;
import com.careerbridge.careerbridge_backend.entity.AptitudeTest;
import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import com.careerbridge.careerbridge_backend.entity.AptitudeQuestionBank;

import com.careerbridge.careerbridge_backend.repository.JobRepository;
import com.careerbridge.careerbridge_backend.repository.CompanyRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeTestRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionRepository;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionBankRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
public class JobService {

    private static final int TEST_QUESTION_COUNT = 10;
    private static final int TEST_DURATION_MINUTES = 30;

    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final AptitudeTestRepository aptitudeTestRepository;
    private final AptitudeQuestionRepository aptitudeQuestionRepository;
    private final AptitudeQuestionBankRepository questionBankRepository;
    private final AptitudeCategoryDetector categoryDetector;

    public JobService(
            JobRepository jobRepository,
            CompanyRepository companyRepository,
            AptitudeTestRepository aptitudeTestRepository,
            AptitudeQuestionRepository aptitudeQuestionRepository,
            AptitudeQuestionBankRepository questionBankRepository,
            AptitudeCategoryDetector categoryDetector) {

        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.aptitudeTestRepository = aptitudeTestRepository;
        this.aptitudeQuestionRepository = aptitudeQuestionRepository;
        this.questionBankRepository = questionBankRepository;
        this.categoryDetector = categoryDetector;
    }

    // CREATE JOB
    @Transactional
    public JobResponse createJob(JobRequest request) {

        if (jobRepository.existsById(request.getJobId())) {
            throw new RuntimeException("Job ID already exists");
        }

        if (!companyRepository.existsById(request.getCompanyId())) {
            throw new RuntimeException("Company not found");
        }

        Job job = new Job();
        copyRequestToEntity(request, job);

        String category = resolveCategory(request);

        job.setAptitudeCategory(category);

        Job savedJob = jobRepository.save(job);

        createAptitudeTestForJob(savedJob);

        return convertToResponse(savedJob);
    }

    // GET ALL JOBS
    public List<JobResponse> getAllJobs() {

        return jobRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // GET JOB BY ID
    public JobResponse getJobById(Integer jobId) {

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        return convertToResponse(job);
    }

    // GET JOBS BY COMPANY
    public List<JobResponse> getJobsByCompany(Integer companyId) {

        if (!companyRepository.existsById(companyId)) {
            throw new RuntimeException("Company not found");
        }

        return jobRepository.findByCompanyId(companyId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // UPDATE JOB
    @Transactional
    public JobResponse updateJob(Integer jobId, JobRequest request) {

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        if (!companyRepository.existsById(request.getCompanyId())) {
            throw new RuntimeException("Company not found");
        }

        copyRequestToEntity(request, job);

        String category = resolveCategory(request);
        job.setAptitudeCategory(category);

        Job updatedJob = jobRepository.save(job);

        // Do not create a duplicate test if one already exists.
        if (aptitudeTestRepository.findByJobId(jobId).isEmpty()) {
            createAptitudeTestForJob(updatedJob);
        }

        return convertToResponse(updatedJob);
    }

    // DELETE JOB
    @Transactional
    public void deleteJob(Integer jobId) {

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        jobRepository.delete(job);
    }

    // GENERATE TESTS FOR EXISTING JOBS THAT DO NOT HAVE TESTS
    @Transactional
    public int generateMissingAptitudeTestsForExistingJobs() {

        int generatedCount = 0;

        List<Job> jobs = jobRepository.findAll();

        for (Job job : jobs) {

            // Skip jobs that already have an aptitude test.
            if (aptitudeTestRepository
                    .findByJobId(job.getJobId())
                    .isPresent()) {
                continue;
            }

            // Detect and save category if it is missing.
            if (job.getAptitudeCategory() == null
                    || job.getAptitudeCategory().isBlank()) {

                String category = categoryDetector.detectCategory(
                        job.getTitle(),
                        job.getDescription()
                );

                job.setAptitudeCategory(category);
                jobRepository.save(job);
            }

            createAptitudeTestForJob(job);
            generatedCount++;
        }

        return generatedCount;
    }

    // DETERMINE CATEGORY
    private String resolveCategory(JobRequest request) {

        String selectedCategory = request.getAptitudeCategory();

        if (selectedCategory != null
                && !selectedCategory.isBlank()
                && !selectedCategory.equalsIgnoreCase("AUTO")) {

            return selectedCategory.trim();
        }

        return categoryDetector.detectCategory(
                request.getTitle(),
                request.getDescription()
        );
    }

    // CREATE A TEST USING THE QUESTION BANK
    private void createAptitudeTestForJob(Job job) {

        // Prevent duplicate tests for the same job.
        if (aptitudeTestRepository
                .findByJobId(job.getJobId())
                .isPresent()) {
            return;
        }

        String category = job.getAptitudeCategory();

        if (category == null || category.isBlank()) {
            category = categoryDetector.detectCategory(
                    job.getTitle(),
                    job.getDescription()
            );

            job.setAptitudeCategory(category);
            jobRepository.save(job);
        }

        List<AptitudeQuestionBank> bankQuestions =
                questionBankRepository.findByCategoryIgnoreCase(category);

        if (bankQuestions.size() < TEST_QUESTION_COUNT) {
            throw new RuntimeException(
                    "Not enough questions in question bank for category: "
                            + category
            );
        }

        // Randomly select 10 questions.
        List<AptitudeQuestionBank> selectedQuestions =
                new ArrayList<>(bankQuestions);

        Collections.shuffle(selectedQuestions);

        selectedQuestions = selectedQuestions.subList(
                0,
                TEST_QUESTION_COUNT
        );

        int totalMarks = selectedQuestions.stream()
                .mapToInt(AptitudeQuestionBank::getMarks)
                .sum();

        // Create aptitude test.
        AptitudeTest test = new AptitudeTest();

        test.setJobId(job.getJobId());
        test.setTestTitle(job.getTitle() + " Aptitude Test");

        test.setInstructions(
                "Answer all questions. Each question has four options. "
                + "Select the correct answer. The test duration is 30 minutes."
        );

        test.setDifficultyLevel("Medium");
        test.setDurationMinutes(TEST_DURATION_MINUTES);
        test.setTotalQuestions(TEST_QUESTION_COUNT);
        test.setTotalMarks(totalMarks);
        test.setTestStatus("Published");

        AptitudeTest savedTest = aptitudeTestRepository.save(test);

        // Copy selected questions into aptitude_question.
        List<AptitudeQuestion> questions = new ArrayList<>();

        int questionNumber = 1;

        for (AptitudeQuestionBank bankQuestion : selectedQuestions) {

            AptitudeQuestion question = new AptitudeQuestion();

            question.setTestId(savedTest.getTestId());
            question.setQuestionNumber(questionNumber++);

            question.setCategory(bankQuestion.getCategory());
            question.setDifficultyLevel(
                    bankQuestion.getDifficultyLevel()
            );

            question.setQuestionText(
                    bankQuestion.getQuestionText()
            );

            question.setOptionA(bankQuestion.getOptionA());
            question.setOptionB(bankQuestion.getOptionB());
            question.setOptionC(bankQuestion.getOptionC());
            question.setOptionD(bankQuestion.getOptionD());

            question.setCorrectAnswer(
                    bankQuestion.getCorrectAnswer()
            );

            question.setMarks(bankQuestion.getMarks());
            question.setExplanation(bankQuestion.getExplanation());

            questions.add(question);
        }

        aptitudeQuestionRepository.saveAll(questions);
    }

    // COPY REQUEST DATA INTO JOB ENTITY
    private void copyRequestToEntity(
            JobRequest request,
            Job job) {

        job.setJobId(request.getJobId());
        job.setCompanyId(request.getCompanyId());
        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setPackageAmount(request.getPackageAmount());
        job.setLocation(request.getLocation());
        job.setMinimumCgpa(request.getMinimumCgpa());
        job.setDeadline(request.getDeadline());
    }

    // CONVERT JOB ENTITY INTO RESPONSE
    private JobResponse convertToResponse(Job job) {

        JobResponse response = new JobResponse();

        response.setJobId(job.getJobId());
        response.setCompanyId(job.getCompanyId());
        response.setTitle(job.getTitle());
        response.setDescription(job.getDescription());
        response.setPackageAmount(job.getPackageAmount());
        response.setLocation(job.getLocation());
        response.setMinimumCgpa(job.getMinimumCgpa());
        response.setDeadline(job.getDeadline());
        response.setAptitudeCategory(job.getAptitudeCategory());

        return response;
    }
}
