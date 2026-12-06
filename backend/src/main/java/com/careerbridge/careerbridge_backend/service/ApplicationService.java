
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.ApplicationRequest;
import com.careerbridge.careerbridge_backend.dto.ApplicationResponse;
import com.careerbridge.careerbridge_backend.entity.*;
import com.careerbridge.careerbridge_backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ApplicationService {

    private final ApplicationRepository applicationRepository;
    private final StudentRepository studentRepository;
    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final JobSkillRepository jobSkillRepository;
    private final JobBranchRepository jobBranchRepository;
    private final AptitudeAssignmentService aptitudeAssignmentService;
    private final NotificationService notificationService;

    public ApplicationService(
            ApplicationRepository applicationRepository,
            StudentRepository studentRepository,
            JobRepository jobRepository,
            CompanyRepository companyRepository,
            StudentSkillRepository studentSkillRepository,
            JobSkillRepository jobSkillRepository,
            JobBranchRepository jobBranchRepository,
            AptitudeAssignmentService aptitudeAssignmentService,
            NotificationService notificationService) {

        this.applicationRepository = applicationRepository;
        this.studentRepository = studentRepository;
        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.jobSkillRepository = jobSkillRepository;
        this.jobBranchRepository = jobBranchRepository;
        this.aptitudeAssignmentService = aptitudeAssignmentService;
        this.notificationService = notificationService;
    }

    @Transactional
    public ApplicationResponse applyForJob(ApplicationRequest request) {

        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new RuntimeException("Student not found"));

        Job job = jobRepository.findById(request.getJobId())
                .orElseThrow(() -> new RuntimeException("Job not found"));

        if (applicationRepository.existsByStudentIdAndJobId(
                request.getStudentId(), request.getJobId())) {
            throw new RuntimeException("You have already applied for this job");
        }

        // Check minimum CGPA
        if (student.getCgpa() == null || job.getMinimumCgpa() == null
                || student.getCgpa().compareTo(job.getMinimumCgpa()) < 0) {
            throw new RuntimeException("You are not eligible due to CGPA requirements");
        }

        // Check branch eligibility
        List<JobBranch> eligibleBranches =
                jobBranchRepository.findByIdJobId(job.getJobId());

        if (!eligibleBranches.isEmpty()) {
            boolean branchEligible = eligibleBranches.stream()
                    .anyMatch(jb -> jb.getId().getBranchId()
                            .equals(student.getBranchId()));

            if (!branchEligible) {
                throw new RuntimeException("Your branch is not eligible for this job");
            }
        }

        // Check required skills
        List<JobSkill> requiredSkills =
                jobSkillRepository.findByIdJobId(job.getJobId());

        Set<Integer> studentSkills = studentSkillRepository
                .findByIdStudentId(student.getStudentId())
                .stream()
                .map(ss -> ss.getId().getSkillId())
                .collect(Collectors.toSet());

        for (JobSkill requiredSkill : requiredSkills) {
            if (!studentSkills.contains(requiredSkill.getId().getSkillId())) {
                throw new RuntimeException("You do not have all required skills");
            }
        }

        // Create and save application
        Application application = new Application();
        application.setStudentId(student.getStudentId());
        application.setJobId(job.getJobId());
        application.setStatus("Applied");
        application.setAppliedDate(LocalDate.now());

        Application savedApplication =
                applicationRepository.save(application);

        // Automatically assign a published aptitude test, if one exists.
        aptitudeAssignmentService.assignTestToNewApplication(savedApplication);

        // Notify the recruiter when a student successfully applies.
        notificationService.createRecruiterNotification(
                job.getCompanyId(),
                "New job application",
                student.getName() + " has applied for the job: " + job.getTitle(),
                "APPLICATION",
                savedApplication.getApplicationId()
        );

        return convertToResponse(savedApplication);
    }

    public List<ApplicationResponse> getApplicationsByStudent(Integer studentId) {

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        return applicationRepository.findByStudentId(studentId)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    public List<ApplicationResponse> getApplicationsByJob(Integer jobId) {

        if (!jobRepository.existsById(jobId)) {
            throw new RuntimeException("Job not found");
        }

        return applicationRepository.findByJobId(jobId)
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Recruiter updates an applicant's status for their own job
    @Transactional
    public ApplicationResponse updateRecruiterApplicationStatus(
            Integer companyId,
            Integer jobId,
            Integer applicationId,
            String status) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new RuntimeException("Company not found"));

        if (!"Verified".equalsIgnoreCase(company.getVerificationStatus())) {
            throw new RuntimeException("Only verified companies can update application status");
        }

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new RuntimeException("Job not found"));

        if (!job.getCompanyId().equals(companyId)) {
            throw new RuntimeException("This job does not belong to your company");
        }

        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new RuntimeException("Application not found"));

        if (!application.getJobId().equals(jobId)) {
            throw new RuntimeException("This application does not belong to the selected job");
        }

        if (status == null) {
            throw new RuntimeException("Application status is required");
        }

        String newStatus = status.trim();

        if (!newStatus.equals("Shortlisted") && !newStatus.equals("Rejected")) {
            throw new RuntimeException(
                    "Recruiters can only set status to Shortlisted or Rejected");
        }

        String currentStatus = application.getStatus();

        if ("Selected".equals(currentStatus) || "Rejected".equals(currentStatus)) {
            throw new RuntimeException(
                    "This application has already reached a final status");
        }

        application.setStatus(newStatus);

        Application updatedApplication =
                applicationRepository.save(application);

        // Notify the student when the recruiter updates the application status.
        notificationService.createNotification(
                application.getStudentId(),
                "Application status updated",
                "Your application for " + job.getTitle()
                        + " has been marked as " + newStatus + ".",
                "APPLICATION_STATUS",
                application.getApplicationId()
        );

        return convertToResponse(updatedApplication);
    }

    private ApplicationResponse convertToResponse(Application application) {

        ApplicationResponse response = new ApplicationResponse();

        response.setApplicationId(application.getApplicationId());
        response.setStudentId(application.getStudentId());
        response.setJobId(application.getJobId());
        response.setStatus(application.getStatus());
        response.setAppliedDate(application.getAppliedDate());

        return response;
    }
}
