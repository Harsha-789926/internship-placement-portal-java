package com.careerbridge.careerbridge_backend.dto;

public class StudentSkillResponse {

    private Integer studentId;
    private Integer skillId;
    private Integer customSkillId;
    private String skillName;
    private boolean custom;

    public StudentSkillResponse() {
    }

    public Integer getStudentId() {
        return studentId;
    }

    public void setStudentId(Integer studentId) {
        this.studentId = studentId;
    }

    public Integer getSkillId() {
        return skillId;
    }

    public void setSkillId(Integer skillId) {
        this.skillId = skillId;
    }

    public Integer getCustomSkillId() {
        return customSkillId;
    }

    public void setCustomSkillId(Integer customSkillId) {
        this.customSkillId = customSkillId;
    }

    public String getSkillName() {
        return skillName;
    }

    public void setSkillName(String skillName) {
        this.skillName = skillName;
    }

    public boolean isCustom() {
        return custom;
    }

    public void setCustom(boolean custom) {
        this.custom = custom;
    }
}