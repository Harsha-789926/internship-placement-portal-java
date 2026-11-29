package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.StudentSkillRequest;
import com.careerbridge.careerbridge_backend.dto.StudentSkillResponse;
import com.careerbridge.careerbridge_backend.dto.StudentCustomSkillRequest;

import com.careerbridge.careerbridge_backend.entity.StudentSkill;
import com.careerbridge.careerbridge_backend.entity.StudentSkillId;
import com.careerbridge.careerbridge_backend.entity.Skill;
import com.careerbridge.careerbridge_backend.entity.StudentCustomSkill;

import com.careerbridge.careerbridge_backend.repository.StudentSkillRepository;
import com.careerbridge.careerbridge_backend.repository.SkillRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;
import com.careerbridge.careerbridge_backend.repository.StudentCustomSkillRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class StudentSkillService {

    private final StudentSkillRepository studentSkillRepository;
    private final SkillRepository skillRepository;
    private final StudentRepository studentRepository;
    private final StudentCustomSkillRepository customSkillRepository;

    public StudentSkillService(
            StudentSkillRepository studentSkillRepository,
            SkillRepository skillRepository,
            StudentRepository studentRepository,
            StudentCustomSkillRepository customSkillRepository) {

        this.studentSkillRepository = studentSkillRepository;
        this.skillRepository = skillRepository;
        this.studentRepository = studentRepository;
        this.customSkillRepository = customSkillRepository;
    }

    // Get predefined skills available to all students
    public List<Skill> getAllSkills() {
        return skillRepository.findAll();
    }

    // Get predefined and custom skills belonging to one student
    public List<StudentSkillResponse> getStudentSkills(Integer studentId) {

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        List<StudentSkillResponse> responses = new ArrayList<>();

        // Predefined skills
        List<StudentSkill> predefinedSkills =
                studentSkillRepository.findByIdStudentId(studentId);

        for (StudentSkill studentSkill : predefinedSkills) {
            responses.add(convertToResponse(studentSkill));
        }

        // Student-specific custom skills
        List<StudentCustomSkill> customSkills =
                customSkillRepository.findByStudentId(studentId);

        for (StudentCustomSkill customSkill : customSkills) {

            StudentSkillResponse response = new StudentSkillResponse();

            response.setStudentId(studentId);
            response.setSkillId(null);
            response.setCustomSkillId(customSkill.getCustomSkillId());
            response.setSkillName(customSkill.getSkillName());
            response.setCustom(true);

            responses.add(response);
        }

        return responses;
    }

    // Add an existing predefined skill
    @Transactional
    public StudentSkillResponse addStudentSkill(StudentSkillRequest request) {

        Integer studentId = request.getStudentId();
        Integer skillId = request.getSkillId();

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() -> new RuntimeException("Skill not found"));

        StudentSkillId id = new StudentSkillId(studentId, skillId);

        if (studentSkillRepository.existsById(id)) {
            throw new RuntimeException("Student already has this skill");
        }

        StudentSkill studentSkill = new StudentSkill(id);
        studentSkillRepository.save(studentSkill);

        StudentSkillResponse response = new StudentSkillResponse();

        response.setStudentId(studentId);
        response.setSkillId(skillId);
        response.setSkillName(skill.getSkillName());
        response.setCustom(false);

        return response;
    }

    // Add a custom skill belonging only to the current student
    @Transactional
    public StudentSkillResponse addCustomSkill(
            StudentCustomSkillRequest request) {

        Integer studentId = request.getStudentId();

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        String skillName = request.getSkillName().trim();

        if (skillName.isEmpty()) {
            throw new RuntimeException("Skill name cannot be empty");
        }

        if (skillName.length() > 100) {
            throw new RuntimeException(
                    "Skill name cannot exceed 100 characters");
        }

        // Do not allow a predefined skill to be added as a custom skill
        if (skillRepository.existsBySkillNameIgnoreCase(skillName)) {
            throw new RuntimeException(
                    "This skill is already available in the predefined skills list. Please select it instead.");
        }

        // Prevent duplicate custom skills for the same student
        if (customSkillRepository
                .existsByStudentIdAndSkillNameIgnoreCase(
                        studentId, skillName)) {

            throw new RuntimeException(
                    "You have already added this skill");
        }

        StudentCustomSkill customSkill = new StudentCustomSkill();

        customSkill.setStudentId(studentId);
        customSkill.setSkillName(skillName);

        StudentCustomSkill savedSkill =
                customSkillRepository.save(customSkill);

        StudentSkillResponse response = new StudentSkillResponse();

        response.setStudentId(studentId);
        response.setSkillId(null);
        response.setCustomSkillId(savedSkill.getCustomSkillId());
        response.setSkillName(savedSkill.getSkillName());
        response.setCustom(true);

        return response;
    }

    // Remove a predefined skill from a student's profile
    @Transactional
    public void removeStudentSkill(Integer studentId, Integer skillId) {

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        StudentSkillId id = new StudentSkillId(studentId, skillId);

        if (!studentSkillRepository.existsById(id)) {
            throw new RuntimeException("Student skill record not found");
        }

        studentSkillRepository.deleteById(id);
    }

    // Remove only the specified student's custom skill
    @Transactional
    public void removeCustomSkill(
            Integer studentId,
            Integer customSkillId) {

        if (!studentRepository.existsById(studentId)) {
            throw new RuntimeException("Student not found");
        }

        StudentCustomSkill customSkill =
                customSkillRepository.findById(customSkillId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Custom skill not found"));

        // Ensure that one student cannot remove another student's skill
        if (!customSkill.getStudentId().equals(studentId)) {
            throw new RuntimeException(
                    "You cannot remove another student's custom skill");
        }

        customSkillRepository.delete(customSkill);
    }

    // Convert predefined skill record into response
    private StudentSkillResponse convertToResponse(
            StudentSkill studentSkill) {

        Integer skillId = studentSkill.getId().getSkillId();

        Skill skill = skillRepository.findById(skillId)
                .orElseThrow(() ->
                        new RuntimeException("Skill not found"));

        StudentSkillResponse response = new StudentSkillResponse();

        response.setStudentId(
                studentSkill.getId().getStudentId());

        response.setSkillId(skillId);
        response.setCustomSkillId(null);
        response.setSkillName(skill.getSkillName());
        response.setCustom(false);

        return response;
    }
}