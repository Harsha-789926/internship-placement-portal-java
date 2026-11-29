
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.Project;
import com.careerbridge.careerbridge_backend.repository.ProjectRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/projects")
@CrossOrigin(origins = "http://localhost:5173")
public class ProjectController {

    private final ProjectRepository projectRepository;
    private final StudentRepository studentRepository;

    public ProjectController(
            ProjectRepository projectRepository,
            StudentRepository studentRepository) {
        this.projectRepository = projectRepository;
        this.studentRepository = studentRepository;
    }

    // View all projects belonging to a student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Project>> getStudentProjects(
            @PathVariable Integer studentId) {

        if (!studentRepository.existsById(studentId)) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(
                projectRepository.findByStudentId(studentId)
        );
    }

    // Add a project
    @PostMapping("/student/{studentId}")
    public ResponseEntity<?> addProject(
            @PathVariable Integer studentId,
            @RequestBody Project request) {

        if (!studentRepository.existsById(studentId)) {
            return ResponseEntity.badRequest()
                    .body("Student not found.");
        }

        if (request.getProjectTitle() == null
                || request.getProjectTitle().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Project title is required.");
        }

        Project project = new Project();
        project.setStudentId(studentId);
        project.setProjectTitle(request.getProjectTitle().trim());
        project.setDescription(request.getDescription());
        project.setTechnologiesUsed(request.getTechnologiesUsed());
        project.setProjectLink(request.getProjectLink());

        LocalDateTime now = LocalDateTime.now();
        project.setCreatedAt(now);
        project.setUpdatedAt(now);

        return ResponseEntity.ok(projectRepository.save(project));
    }

    // Update an existing project belonging to the student
    @PutMapping("/{projectId}/student/{studentId}")
    public ResponseEntity<?> updateProject(
            @PathVariable Integer projectId,
            @PathVariable Integer studentId,
            @RequestBody Project request) {

        Project project = projectRepository
                .findByProjectIdAndStudentId(projectId, studentId)
                .orElse(null);

        if (project == null) {
            return ResponseEntity.notFound().build();
        }

        if (request.getProjectTitle() == null
                || request.getProjectTitle().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Project title is required.");
        }

        project.setProjectTitle(request.getProjectTitle().trim());
        project.setDescription(request.getDescription());
        project.setTechnologiesUsed(request.getTechnologiesUsed());
        project.setProjectLink(request.getProjectLink());
        project.setUpdatedAt(LocalDateTime.now());

        return ResponseEntity.ok(projectRepository.save(project));
    }

    // Delete a project belonging to the student
    @DeleteMapping("/{projectId}/student/{studentId}")
    public ResponseEntity<?> deleteProject(
            @PathVariable Integer projectId,
            @PathVariable Integer studentId) {

        Project project = projectRepository
                .findByProjectIdAndStudentId(projectId, studentId)
                .orElse(null);

        if (project == null) {
            return ResponseEntity.notFound().build();
        }

        projectRepository.delete(project);

        return ResponseEntity.ok("Project deleted successfully.");
    }
}
