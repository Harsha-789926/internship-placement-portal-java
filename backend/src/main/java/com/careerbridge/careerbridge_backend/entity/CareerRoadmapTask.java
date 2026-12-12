package com.careerbridge.careerbridge_backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CAREER_ROADMAP_TASK")
public class CareerRoadmapTask {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "task_id")
    private Integer taskId;

    @Column(name = "roadmap_id", nullable = false)
    private Integer roadmapId;

    @Column(name = "week_number", nullable = false)
    private Integer weekNumber;

    @Column(name = "week_title", nullable = false, length = 180)
    private String weekTitle;

    @Column(name = "task_title", nullable = false, length = 220)
    private String taskTitle;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "PENDING";

    public Integer getTaskId() { return taskId; }
    public void setTaskId(Integer taskId) { this.taskId = taskId; }
    public Integer getRoadmapId() { return roadmapId; }
    public void setRoadmapId(Integer roadmapId) { this.roadmapId = roadmapId; }
    public Integer getWeekNumber() { return weekNumber; }
    public void setWeekNumber(Integer weekNumber) { this.weekNumber = weekNumber; }
    public String getWeekTitle() { return weekTitle; }
    public void setWeekTitle(String weekTitle) { this.weekTitle = weekTitle; }
    public String getTaskTitle() { return taskTitle; }
    public void setTaskTitle(String taskTitle) { this.taskTitle = taskTitle; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
