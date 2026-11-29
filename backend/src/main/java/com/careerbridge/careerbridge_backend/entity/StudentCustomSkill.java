package com.careerbridge.careerbridge_backend.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "STUDENT_CUSTOM_SKILL",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_student_custom_skill",
            columnNames = {"student_id", "skill_name"}
        )
    }
)
public class StudentCustomSkill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "custom_skill_id")
    private Integer customSkillId;

    @Column(name = "student_id", nullable = false)
    private Integer studentId;

    @Column(name = "skill_name", nullable = false, length = 100)
    private String skillName;

    public StudentCustomSkill() {
    }

    public Integer getCustomSkillId() {
        return customSkillId;
    }

    public void setCustomSkillId(Integer customSkillId) {
        this.customSkillId = customSkillId;
    }

    public Integer getStudentId() {
        return studentId;
    }

    public void setStudentId(Integer studentId) {
        this.studentId = studentId;
    }

    public String getSkillName() {
        return skillName;
    }

    public void setSkillName(String skillName) {
        this.skillName = skillName;
    }
}