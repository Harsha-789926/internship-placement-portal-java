
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.Student;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/students")
public class ResumeController {

    private final StudentRepository studentRepository;

    @Value("${careerbridge.upload-dir:uploads/resumes}")
    private String uploadDirectory;

    public ResumeController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    // Upload or replace a student's resume
    @PostMapping("/{studentId}/resume")
    public ResponseEntity<?> uploadResume(
            @PathVariable Integer studentId,
            @RequestParam("file") MultipartFile file) {

        try {
            Student student = studentRepository.findById(studentId)
                    .orElse(null);

            if (student == null) {
                return ResponseEntity.notFound().build();
            }

            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest()
                        .body("Please select a resume file.");
            }

            if (file.getSize() > 5 * 1024 * 1024) {
                return ResponseEntity.badRequest()
                        .body("Resume file must not exceed 5 MB.");
            }

            String originalName = file.getOriginalFilename();

            if (originalName == null || originalName.trim().isEmpty()) {
                return ResponseEntity.badRequest()
                        .body("Invalid file name.");
            }

            String extension = originalName.substring(
                    originalName.lastIndexOf('.') + 1
            ).toLowerCase();

            if (!extension.equals("pdf")
                    && !extension.equals("doc")
                    && !extension.equals("docx")) {
                return ResponseEntity.badRequest()
                        .body("Only PDF, DOC, and DOCX files are allowed.");
            }

            Path directory = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Files.createDirectories(directory);

            String storedFileName = studentId + "_"
                    + UUID.randomUUID() + "." + extension;

            Path destination = directory.resolve(storedFileName)
                    .normalize();

            if (!destination.startsWith(directory)) {
                return ResponseEntity.badRequest()
                        .body("Invalid file path.");
            }

            file.transferTo(destination);

            String oldResume = student.getResumePath();

            student.setResumePath(storedFileName);
            studentRepository.save(student);

            // Delete the previous resume after the new one is saved.
            if (oldResume != null && !oldResume.isBlank()) {
                Path oldFile = directory.resolve(
                        Paths.get(oldResume).getFileName().toString()
                ).normalize();

                if (oldFile.startsWith(directory)
                        && !oldFile.equals(destination)) {
                    Files.deleteIfExists(oldFile);
                }
            }

            return ResponseEntity.ok(
                    "Resume uploaded successfully."
            );

        } catch (IOException e) {
            return ResponseEntity.internalServerError()
                    .body("Unable to upload resume.");
        }
    }

    // View or download the student's current resume
    @GetMapping("/{studentId}/resume")
    public ResponseEntity<Resource> getResume(
            @PathVariable Integer studentId) {

        Student student = studentRepository.findById(studentId)
                .orElse(null);

        if (student == null || student.getResumePath() == null
                || student.getResumePath().isBlank()) {
            return ResponseEntity.notFound().build();
        }

        try {
            Path directory = Paths.get(uploadDirectory)
                    .toAbsolutePath()
                    .normalize();

            Path resumePath = directory.resolve(
                    Paths.get(student.getResumePath())
                            .getFileName().toString()
            ).normalize();

            if (!resumePath.startsWith(directory)
                    || !Files.exists(resumePath)
                    || !Files.isRegularFile(resumePath)) {
                return ResponseEntity.notFound().build();
            }

            Resource resource = new FileSystemResource(resumePath);

            String extension = student.getResumePath()
                    .substring(student.getResumePath().lastIndexOf('.') + 1)
                    .toLowerCase();

            MediaType mediaType = extension.equals("pdf")
                    ? MediaType.APPLICATION_PDF
                    : MediaType.APPLICATION_OCTET_STREAM;

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"resume." + extension + "\""
                    )
                    .body(resource);

        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
