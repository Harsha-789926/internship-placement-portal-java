
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.Application;
import com.careerbridge.careerbridge_backend.entity.Interview;
import com.careerbridge.careerbridge_backend.entity.Job;
import com.careerbridge.careerbridge_backend.dto.BulkInterviewScheduleRequest;

import com.careerbridge.careerbridge_backend.repository.ApplicationRepository;
import com.careerbridge.careerbridge_backend.repository.InterviewRepository;
import com.careerbridge.careerbridge_backend.repository.JobRepository;
import com.careerbridge.careerbridge_backend.service.NotificationService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.DayOfWeek;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.List;

@Service
public class InterviewService {

    private final InterviewRepository interviewRepository;
    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final NotificationService notificationService;

    public InterviewService(
            InterviewRepository interviewRepository,
            ApplicationRepository applicationRepository,
            JobRepository jobRepository,
            NotificationService notificationService) {

        this.interviewRepository = interviewRepository;
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.notificationService = notificationService;
    }

    // Schedule first or next interview round
    @Transactional
    public Interview scheduleInterview(
            Integer applicationId,
            Integer recruiterCompanyId,
            String roundName,
            LocalDateTime startTime,
            LocalDateTime endTime,
            String interviewMode,
            String meetingLink,
            String location,
            String instructions) {

        Application application = applicationRepository.findById(applicationId)
                .orElseThrow(() ->
                        new RuntimeException("Application not found"));

        Job job = jobRepository.findById(application.getJobId())
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        if (!job.getCompanyId().equals(recruiterCompanyId)) {
            throw new RuntimeException("Unauthorized recruiter");
        }

        List<Interview> previousInterviews =
                interviewRepository.findByApplicationIdOrderByRoundNumberAsc(
                        applicationId);

        int roundNumber = previousInterviews.size() + 1;

        if (previousInterviews.isEmpty()) {

            if (!"Shortlisted".equalsIgnoreCase(application.getStatus())) {
                throw new RuntimeException(
                        "Only shortlisted applications can enter the first interview round");
            }

        } else {

            Interview previousInterview =
                    previousInterviews.get(previousInterviews.size() - 1);

            if (!"Passed".equalsIgnoreCase(previousInterview.getResult())) {
                throw new RuntimeException(
                        "The previous interview round must be passed first");
            }
        }

        if (roundName == null || roundName.isBlank()) {
            throw new RuntimeException("Round name is required");
        }

        if (startTime == null || !startTime.isAfter(LocalDateTime.now())) {
            throw new RuntimeException("Interview must be scheduled in the future");
        }

        if (endTime == null || !endTime.isAfter(startTime)) {
            throw new RuntimeException("End time must be after start time");
        }

        if (interviewMode == null || interviewMode.isBlank()) {
            throw new RuntimeException("Interview mode is required");
        }

        if ("Online".equalsIgnoreCase(interviewMode)
                && (meetingLink == null || meetingLink.isBlank())) {
            throw new RuntimeException("Meeting link is required for online interviews");
        }

        if ("Offline".equalsIgnoreCase(interviewMode)
                && (location == null || location.isBlank())) {
            throw new RuntimeException("Location is required for offline interviews");
        }

        Interview interview = new Interview();

        interview.setApplicationId(application.getApplicationId());
        interview.setStudentId(application.getStudentId());
        interview.setJobId(application.getJobId());

        interview.setRoundName(roundName);
        interview.setRoundNumber(roundNumber);

        interview.setInterviewDateTime(startTime);
        interview.setInterviewEndDateTime(endTime);

        interview.setInterviewMode(interviewMode);
        interview.setMeetingLink(meetingLink);
        interview.setLocation(location);
        interview.setInstructions(instructions);

        interview.setStatus("Scheduled");
        interview.setResult("Pending");

        Interview savedInterview = interviewRepository.save(interview);

        application.setStatus("Interview Scheduled");
        applicationRepository.save(application);
        notificationService.createNotification(application.getStudentId(),
                "Interview Scheduled",
                "Your " + roundName + " interview is scheduled for " + startTime + ". Mode: " + interviewMode
                        + (meetingLink != null && !meetingLink.isBlank() ? ". Meeting link: " + meetingLink : "")
                        + (location != null && !location.isBlank() ? ". Location: " + location : ""),
                "INTERVIEW", savedInterview.getInterviewId());

        return savedInterview;
    }

    public List<Map<String, Object>> getShortlistedApplications(Integer recruiterCompanyId, List<Integer> jobIds) {
        if (recruiterCompanyId == null || jobIds == null || jobIds.isEmpty()) {
            throw new RuntimeException("Company and at least one job are required");
        }
        for (Integer jobId : jobIds) {
            Job job = jobRepository.findById(jobId)
                    .orElseThrow(() -> new RuntimeException("Job not found: " + jobId));
            if (!job.getCompanyId().equals(recruiterCompanyId)) {
                throw new RuntimeException("Job " + jobId + " does not belong to your company");
            }
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Application app : applicationRepository.findByJobIdIn(jobIds)) {
            List<Interview> previous = interviewRepository
                    .findByApplicationIdOrderByRoundNumberAsc(app.getApplicationId());
            boolean eligible = previous.isEmpty()
                    ? "Shortlisted".equalsIgnoreCase(app.getStatus())
                    : "Interview Scheduled".equalsIgnoreCase(app.getStatus())
                      && "Passed".equalsIgnoreCase(previous.get(previous.size() - 1).getResult());
            if (!eligible) continue;
            Job job = jobRepository.findById(app.getJobId()).orElseThrow();
            Map<String, Object> row = new HashMap<>();
            row.put("applicationId", app.getApplicationId());
            row.put("studentId", app.getStudentId());
            row.put("jobId", app.getJobId());
            row.put("jobTitle", job.getTitle());
            row.put("nextRoundNumber", previous.size() + 1);
            result.add(row);
        }
        return result;
    }

    // Bulk schedule interviews with automatic weekday time-slot allocation.
    @Transactional
    public List<Interview> bulkScheduleInterviews(BulkInterviewScheduleRequest request) {
        if (request == null || request.getRecruiterCompanyId() == null) {
            throw new RuntimeException("Recruiter company is required");
        }
        if (request.getApplicationIds() == null || request.getApplicationIds().isEmpty()) {
            throw new RuntimeException("Select at least one shortlisted student");
        }
        if (request.getRoundName() == null || request.getRoundName().isBlank()) {
            throw new RuntimeException("Round name is required");
        }
        if (request.getStartDate() == null || request.getStartDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Start date must be today or a future date");
        }
        if (request.getWorkingStartTime() == null || request.getWorkingEndTime() == null
                || !request.getWorkingEndTime().isAfter(request.getWorkingStartTime())) {
            throw new RuntimeException("Valid working hours are required");
        }
        if (request.getDurationMinutes() == null || request.getDurationMinutes() < 5
                || request.getDurationMinutes() > 480) {
            throw new RuntimeException("Interview duration must be between 5 and 480 minutes");
        }
        if (request.getBreakMinutes() == null || request.getBreakMinutes() < 0
                || request.getBreakMinutes() > 240) {
            throw new RuntimeException("Break duration must be between 0 and 240 minutes");
        }
        String mode = request.getInterviewMode();
        if (!"Online".equalsIgnoreCase(mode) && !"Offline".equalsIgnoreCase(mode)) {
            throw new RuntimeException("Interview mode must be Online or Offline");
        }
        if ("Online".equalsIgnoreCase(mode)
                && (request.getMeetingLink() == null || request.getMeetingLink().isBlank())) {
            throw new RuntimeException("Meeting link is required for online interviews");
        }
        if ("Offline".equalsIgnoreCase(mode)
                && (request.getLocation() == null || request.getLocation().isBlank())) {
            throw new RuntimeException("Location is required for offline interviews");
        }

        List<Integer> uniqueIds = new ArrayList<>(new LinkedHashSet<>(request.getApplicationIds()));
        List<Application> applications = new ArrayList<>();
        Set<Integer> jobIds = new HashSet<>();
        for (Integer id : uniqueIds) {
            Application app = applicationRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Application not found: " + id));
            Job job = jobRepository.findById(app.getJobId())
                    .orElseThrow(() -> new RuntimeException("Job not found for application: " + id));
            if (!job.getCompanyId().equals(request.getRecruiterCompanyId())) {
                throw new RuntimeException("Application " + id + " does not belong to your company");
            }
            List<Interview> previous = interviewRepository
                    .findByApplicationIdOrderByRoundNumberAsc(id);
            if (previous.isEmpty()) {
                if (!"Shortlisted".equalsIgnoreCase(app.getStatus())) {
                    throw new RuntimeException("Application " + id + " is not shortlisted");
                }
            } else {
                Interview last = previous.get(previous.size() - 1);
                if (!"Passed".equalsIgnoreCase(last.getResult())) {
                    throw new RuntimeException("Application " + id + " has not passed its previous round");
                }
            }
            applications.add(app);
            jobIds.add(app.getJobId());
        }

        // Reserve slots against all already scheduled interviews for this company.
        List<Integer> companyJobIds = jobRepository.findByCompanyId(request.getRecruiterCompanyId())
                .stream().map(Job::getJobId).toList();
        List<Interview> existing = interviewRepository.findByJobIdInOrderByInterviewDateTimeAsc(companyJobIds);
        List<Interview> created = new ArrayList<>();
        LocalDate date = request.getStartDate();
        LocalTime slotStart = request.getWorkingStartTime();
        int duration = request.getDurationMinutes();
        int breakMins = request.getBreakMinutes();
        int guard = 0;

        for (Application app : applications) {
            int roundNumber = interviewRepository.countByApplicationId(app.getApplicationId()) + 1;
            LocalDateTime start = null;
            LocalDateTime end = null;
            while (start == null) {
                if (++guard > 10000) throw new RuntimeException("Could not allocate all interview slots");
                if (date.getDayOfWeek() == DayOfWeek.SATURDAY || date.getDayOfWeek() == DayOfWeek.SUNDAY) {
                    date = date.plusDays(1);
                    slotStart = request.getWorkingStartTime();
                    continue;
                }
                LocalTime proposedEnd = slotStart.plusMinutes(duration);
                if (proposedEnd.isAfter(request.getWorkingEndTime())) {
                    date = date.plusDays(1);
                    slotStart = request.getWorkingStartTime();
                    continue;
                }
                LocalDateTime candidateStart = LocalDateTime.of(date, slotStart);
                LocalDateTime candidateEnd = LocalDateTime.of(date, proposedEnd);
                if (!candidateStart.isAfter(LocalDateTime.now())) {
                    LocalTime nextPossible = LocalDateTime.now().toLocalTime().plusMinutes(1).withSecond(0).withNano(0);
                    if (date.equals(LocalDate.now()) && nextPossible.isAfter(slotStart)) {
                        slotStart = nextPossible;
                    } else {
                        date = date.plusDays(1);
                        slotStart = request.getWorkingStartTime();
                    }
                    continue;
                }
                boolean conflict = existing.stream().anyMatch(old ->
                        "Scheduled".equalsIgnoreCase(old.getStatus())
                        && old.getInterviewDateTime() != null
                        && old.getInterviewEndDateTime() != null
                        && candidateStart.isBefore(old.getInterviewEndDateTime())
                        && candidateEnd.isAfter(old.getInterviewDateTime()));
                if (conflict) {
                    slotStart = proposedEnd.plusMinutes(breakMins);
                    if (!slotStart.plusMinutes(duration).isAfter(request.getWorkingEndTime())) {
                        continue;
                    }
                    date = date.plusDays(1);
                    slotStart = request.getWorkingStartTime();
                    continue;
                }
                start = candidateStart;
                end = candidateEnd;
            }

            Interview interview = new Interview();
            interview.setApplicationId(app.getApplicationId());
            interview.setStudentId(app.getStudentId());
            interview.setJobId(app.getJobId());
            interview.setRoundName(request.getRoundName().trim());
            interview.setRoundNumber(roundNumber);
            interview.setInterviewDateTime(start);
            interview.setInterviewEndDateTime(end);
            interview.setInterviewMode(mode);
            interview.setMeetingLink(request.getMeetingLink());
            interview.setLocation(request.getLocation());
            interview.setInstructions(request.getInstructions());
            interview.setStatus("Scheduled");
            interview.setResult("Pending");
            Interview saved = interviewRepository.save(interview);
            created.add(saved);
            notificationService.createNotification(app.getStudentId(),
                    "Interview Scheduled",
                    "Your " + request.getRoundName().trim() + " interview is scheduled for " + start
                            + ". Mode: " + mode
                            + (request.getMeetingLink() != null && !request.getMeetingLink().isBlank() ? ". Meeting link: " + request.getMeetingLink() : "")
                            + (request.getLocation() != null && !request.getLocation().isBlank() ? ". Location: " + request.getLocation() : ""),
                    "INTERVIEW", saved.getInterviewId());
            existing.add(saved);
            date = start.toLocalDate();
            slotStart = end.toLocalTime().plusMinutes(breakMins);
        }
        for (Application app : applications) {
            app.setStatus("Interview Scheduled");
            applicationRepository.save(app);
        }
        return created;
    }

    // Get all interviews for a student
    public List<Interview> getStudentInterviews(Integer studentId) {
        return interviewRepository
                .findByStudentIdOrderByInterviewDateTimeAsc(studentId);
    }

    // Get all interviews for a job
    public List<Interview> getJobInterviews(Integer jobId) {
        return interviewRepository
                .findByJobIdOrderByInterviewDateTimeAsc(jobId);
    }

    // Get all rounds for an application
    public List<Interview> getApplicationInterviews(Integer applicationId) {
        return interviewRepository
                .findByApplicationIdOrderByRoundNumberAsc(applicationId);
    }

    // Record interview result
    @Transactional
    public Interview updateInterviewResult(
            Integer interviewId,
            Integer recruiterCompanyId,
            String result) {

        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() ->
                        new RuntimeException("Interview not found"));

        Job job = jobRepository.findById(interview.getJobId())
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        if (!job.getCompanyId().equals(recruiterCompanyId)) {
            throw new RuntimeException("Unauthorized recruiter");
        }

        if (!"Scheduled".equalsIgnoreCase(interview.getStatus())) {
            throw new RuntimeException(
                    "Only scheduled interviews can have their result updated");
        }

        if (!"Passed".equalsIgnoreCase(result)
                && !"Failed".equalsIgnoreCase(result)) {
            throw new RuntimeException(
                    "Result must be Passed or Failed");
        }

        interview.setResult(result);
        interview.setStatus("Completed");

        Interview savedInterview = interviewRepository.save(interview);

        Application application = applicationRepository.findById(interview.getApplicationId())
                .orElseThrow(() -> new RuntimeException("Application not found"));
        notificationService.createNotification(interview.getStudentId(),
                "Interview Result Published",
                "Your " + interview.getRoundName() + " result is: " + result + ".",
                "INTERVIEW_RESULT", interview.getInterviewId());

        if ("Failed".equalsIgnoreCase(result)) {
            application = applicationRepository
                    .findById(interview.getApplicationId())
                    .orElseThrow(() ->
                            new RuntimeException("Application not found"));

            application.setStatus("Rejected");
            applicationRepository.save(application);
        }

        return savedInterview;
    }

    // Validate every result first, then update all rows in one transaction.
    @Transactional
    public List<Interview> updateBulkInterviewResults(Integer recruiterCompanyId, Map<Integer, String> results) {
        if (recruiterCompanyId == null || results == null || results.isEmpty()) {
            throw new RuntimeException("Company and at least one interview result are required");
        }
        List<Interview> targets = new ArrayList<>();
        for (Map.Entry<Integer, String> entry : results.entrySet()) {
            Interview interview = interviewRepository.findById(entry.getKey())
                    .orElseThrow(() -> new RuntimeException("Interview not found: " + entry.getKey()));
            Job job = jobRepository.findById(interview.getJobId())
                    .orElseThrow(() -> new RuntimeException("Job not found"));
            if (!job.getCompanyId().equals(recruiterCompanyId)) throw new RuntimeException("Unauthorized interview: " + entry.getKey());
            if (!"Scheduled".equalsIgnoreCase(interview.getStatus())) throw new RuntimeException("Interview " + entry.getKey() + " is not scheduled");
            String value = entry.getValue();
            if (value == null || (!"Passed".equalsIgnoreCase(value.trim()) && !"Failed".equalsIgnoreCase(value.trim()))) {
                throw new RuntimeException("Interview " + entry.getKey() + " result must be Passed or Failed");
            }
            targets.add(interview);
        }
        List<Interview> saved = new ArrayList<>();
        for (Interview interview : targets) {
            String value = results.get(interview.getInterviewId()).trim();
            interview.setResult(value);
            interview.setStatus("Completed");
            saved.add(interviewRepository.save(interview));
            if ("Failed".equalsIgnoreCase(value)) {
                Application app = applicationRepository.findById(interview.getApplicationId()).orElseThrow();
                app.setStatus("Rejected");
                applicationRepository.save(app);
            }
            notificationService.createNotification(interview.getStudentId(), "Interview Result Published",
                    "Your " + interview.getRoundName() + " result is: " + value + ".", "INTERVIEW_RESULT", interview.getInterviewId());
        }
        return saved;
    }

    // Cancel an interview
    @Transactional
    public Interview cancelInterview(
            Integer interviewId,
            Integer recruiterCompanyId) {

        Interview interview = interviewRepository.findById(interviewId)
                .orElseThrow(() ->
                        new RuntimeException("Interview not found"));

        Job job = jobRepository.findById(interview.getJobId())
                .orElseThrow(() ->
                        new RuntimeException("Job not found"));

        if (!job.getCompanyId().equals(recruiterCompanyId)) {
            throw new RuntimeException("Unauthorized recruiter");
        }

        if (!"Scheduled".equalsIgnoreCase(interview.getStatus())) {
            throw new RuntimeException(
                    "Only scheduled interviews can be cancelled");
        }

        interview.setStatus("Cancelled");
        Interview saved = interviewRepository.save(interview);
        notificationService.createNotification(interview.getStudentId(),
                "Interview Cancelled",
                "Your " + interview.getRoundName() + " interview scheduled for "
                        + interview.getInterviewDateTime() + " has been cancelled.",
                "INTERVIEW", interview.getInterviewId());
        return saved;
    }
}
