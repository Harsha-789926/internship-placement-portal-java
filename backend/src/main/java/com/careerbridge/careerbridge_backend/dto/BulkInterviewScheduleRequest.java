package com.careerbridge.careerbridge_backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class BulkInterviewScheduleRequest {
    private Integer recruiterCompanyId;
    private List<Integer> applicationIds;
    private String roundName;
    private LocalDate startDate;
    private LocalTime workingStartTime;
    private LocalTime workingEndTime;
    private Integer durationMinutes;
    private Integer breakMinutes;
    private String interviewMode;
    private String meetingLink;
    private String location;
    private String instructions;

    public Integer getRecruiterCompanyId() { return recruiterCompanyId; }
    public void setRecruiterCompanyId(Integer recruiterCompanyId) { this.recruiterCompanyId = recruiterCompanyId; }
    public List<Integer> getApplicationIds() { return applicationIds; }
    public void setApplicationIds(List<Integer> applicationIds) { this.applicationIds = applicationIds; }
    public String getRoundName() { return roundName; }
    public void setRoundName(String roundName) { this.roundName = roundName; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalTime getWorkingStartTime() { return workingStartTime; }
    public void setWorkingStartTime(LocalTime workingStartTime) { this.workingStartTime = workingStartTime; }
    public LocalTime getWorkingEndTime() { return workingEndTime; }
    public void setWorkingEndTime(LocalTime workingEndTime) { this.workingEndTime = workingEndTime; }
    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }
    public Integer getBreakMinutes() { return breakMinutes; }
    public void setBreakMinutes(Integer breakMinutes) { this.breakMinutes = breakMinutes; }
    public String getInterviewMode() { return interviewMode; }
    public void setInterviewMode(String interviewMode) { this.interviewMode = interviewMode; }
    public String getMeetingLink() { return meetingLink; }
    public void setMeetingLink(String meetingLink) { this.meetingLink = meetingLink; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
}
