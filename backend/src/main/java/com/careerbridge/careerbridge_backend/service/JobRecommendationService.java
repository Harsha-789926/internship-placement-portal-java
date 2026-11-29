
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.JobRecommendationResponse;
import com.careerbridge.careerbridge_backend.entity.*;
import com.careerbridge.careerbridge_backend.repository.*;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class JobRecommendationService {

    private final StudentRepository studentRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final StudentCustomSkillRepository studentCustomSkillRepository;
    private final JobSkillRepository jobSkillRepository;
    private final JobBranchRepository jobBranchRepository;
    private final SkillRepository skillRepository;
    private final CareerInterestRepository careerInterestRepository;

    public JobRecommendationService(
            StudentRepository studentRepository,
            JobRepository jobRepository,
            ApplicationRepository applicationRepository,
            StudentSkillRepository studentSkillRepository,
            StudentCustomSkillRepository studentCustomSkillRepository,
            JobSkillRepository jobSkillRepository,
            JobBranchRepository jobBranchRepository,
            SkillRepository skillRepository,
            CareerInterestRepository careerInterestRepository) {

        this.studentRepository = studentRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.studentCustomSkillRepository = studentCustomSkillRepository;
        this.jobSkillRepository = jobSkillRepository;
        this.jobBranchRepository = jobBranchRepository;
        this.skillRepository = skillRepository;
        this.careerInterestRepository = careerInterestRepository;
    }

    public List<JobRecommendationResponse> getRecommendations(Integer studentId) {

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // Get predefined student skills.
        Set<Integer> studentSkillIds = studentSkillRepository
                .findByIdStudentId(studentId)
                .stream()
                .map(skill -> skill.getId().getSkillId())
                .collect(Collectors.toSet());

        Set<String> studentSkillNames = studentSkillIds.stream()
                .map(skillId -> skillRepository.findById(skillId)
                        .map(Skill::getSkillName)
                        .orElse(""))
                .filter(name -> !name.isBlank())
                .map(this::normalize)
                .collect(Collectors.toSet());

        // Get student-specific custom skills.
        Set<String> customSkillNames = studentCustomSkillRepository
                .findByStudentId(studentId)
                .stream()
                .map(StudentCustomSkill::getSkillName)
                .filter(Objects::nonNull)
                .map(this::normalize)
                .filter(name -> !name.isBlank())
                .collect(Collectors.toSet());

        // Combine predefined and custom skills.
        Set<String> allStudentSkillNames = new HashSet<>(studentSkillNames);
        allStudentSkillNames.addAll(customSkillNames);

        // Get career interests.
        List<String> studentInterests = careerInterestRepository
                .findByStudentId(studentId)
                .stream()
                .map(CareerInterest::getInterestName)
                .filter(Objects::nonNull)
                .map(this::normalize)
                .toList();

        // Get jobs already applied for.
        Set<Integer> appliedJobIds = applicationRepository
                .findByStudentId(studentId)
                .stream()
                .map(Application::getJobId)
                .collect(Collectors.toSet());

        List<JobRecommendationResponse> recommendations = new ArrayList<>();

        for (Job job : jobRepository.findAll()) {

            // Exclude expired jobs.
            if (job.getDeadline() == null
                    || job.getDeadline().isBefore(LocalDate.now())) {
                continue;
            }

            // Exclude already-applied jobs.
            if (appliedJobIds.contains(job.getJobId())) {
                continue;
            }

            // Check minimum CGPA.
            if (student.getCgpa() == null
                    || job.getMinimumCgpa() == null
                    || student.getCgpa().compareTo(job.getMinimumCgpa()) < 0) {
                continue;
            }

            // Check branch eligibility.
            List<JobBranch> eligibleBranches =
                    jobBranchRepository.findByIdJobId(job.getJobId());

            if (!eligibleBranches.isEmpty()) {

                boolean branchEligible = eligibleBranches.stream()
                        .anyMatch(branch ->
                                Objects.equals(
                                        branch.getId().getBranchId(),
                                        student.getBranchId()
                                ));

                if (!branchEligible) {
                    continue;
                }
            }

            // Get job's required predefined skills.
            List<JobSkill> requiredSkills =
                    jobSkillRepository.findByIdJobId(job.getJobId());

            Set<Integer> requiredSkillIds = requiredSkills.stream()
                    .map(skill -> skill.getId().getSkillId())
                    .collect(Collectors.toSet());

            // Keep the original eligibility rule:
            // all required predefined skills must be present.
            if (!studentSkillIds.containsAll(requiredSkillIds)) {
                continue;
            }

            // Get required skill names.
            List<String> matchingSkills = requiredSkillIds.stream()
                    .map(skillId -> skillRepository.findById(skillId)
                            .map(Skill::getSkillName)
                            .orElse(null))
                    .filter(Objects::nonNull)
                    .collect(Collectors.toCollection(ArrayList::new));

            // Also match custom and predefined skills against
            // the job title and description.
            for (String skillName : allStudentSkillNames) {

                boolean alreadyAdded = matchingSkills.stream()
                        .anyMatch(existing ->
                                normalize(existing).equals(skillName));

                if (!alreadyAdded
                        && (containsIgnoreCase(job.getTitle(), skillName)
                        || containsIgnoreCase(job.getDescription(), skillName))) {

                    matchingSkills.add(skillName);
                }
            }

            // Find matching career interests.
            List<String> matchingInterests = studentInterests.stream()
                    .filter(interest ->
                            containsIgnoreCase(job.getTitle(), interest)
                            || containsIgnoreCase(job.getDescription(), interest))
                    .toList();

            // Calculate rule-based match score.
            double skillScore = requiredSkillIds.isEmpty()
                    ? 100.0
                    : 70.0;

            double interestScore = studentInterests.isEmpty()
                    ? 0.0
                    : matchingInterests.isEmpty() ? 0.0 : 30.0;

            double matchPercentage = Math.min(
                    100.0,
                    skillScore + interestScore
            );

            JobRecommendationResponse response =
                    new JobRecommendationResponse();

            response.setJobId(job.getJobId());
            response.setCompanyId(job.getCompanyId());
            response.setTitle(job.getTitle());
            response.setDescription(job.getDescription());
            response.setPackageAmount(job.getPackageAmount());
            response.setLocation(job.getLocation());
            response.setMinimumCgpa(job.getMinimumCgpa());
            response.setDeadline(job.getDeadline());

            response.setMatchPercentage(matchPercentage);
            response.setMatchingSkills(matchingSkills);
            response.setMissingSkills(Collections.emptyList());
            response.setMatchingInterests(matchingInterests);

            response.setRecommendationReason(
                    buildReason(matchingSkills, matchingInterests)
            );

            recommendations.add(response);
        }

        // Highest matching jobs first.
        recommendations.sort(
                Comparator.comparingDouble(
                        JobRecommendationResponse::getMatchPercentage
                ).reversed()
        );

        return recommendations;
    }

    private String buildReason(
            List<String> matchingSkills,
            List<String> matchingInterests) {

        List<String> reasons = new ArrayList<>();

        if (!matchingSkills.isEmpty()) {
            reasons.add("Your skills match this job: "
                    + String.join(", ", matchingSkills));
        }

        if (!matchingInterests.isEmpty()) {
            reasons.add("This job matches your career interests: "
                    + String.join(", ", matchingInterests));
        }

        if (reasons.isEmpty()) {
            return "You satisfy this job's eligibility requirements.";
        }

        return String.join(". ", reasons) + ".";
    }

    private boolean containsIgnoreCase(String text, String search) {
        return text != null
                && search != null
                && !search.isBlank()
                && text.toLowerCase(Locale.ROOT)
                        .contains(search.toLowerCase(Locale.ROOT));
    }

    private String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
