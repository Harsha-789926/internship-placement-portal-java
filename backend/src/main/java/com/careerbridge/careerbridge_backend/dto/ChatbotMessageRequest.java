package com.careerbridge.careerbridge_backend.dto;

import java.util.List;

public class ChatbotMessageRequest {

    private String message;
    private String studentName;
    private String branch;
    private String skills;
    private List<ChatHistoryMessage> history;

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }

    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }

    public List<ChatHistoryMessage> getHistory() { return history; }
    public void setHistory(List<ChatHistoryMessage> history) { this.history = history; }

    public static class ChatHistoryMessage {
        private String role;
        private String content;

        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }
}
