
package com.careerbridge.careerbridge_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.careerbridge.careerbridge_backend.entity.CareerInterest;
import com.careerbridge.careerbridge_backend.repository.CareerInterestRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

@RestController
@RequestMapping("/api/career-interests")
@CrossOrigin(origins = "http://localhost:5173")
public class CareerInterestController {

    private final CareerInterestRepository interestRepository;
    private final StudentRepository studentRepository;

    public CareerInterestController(
        CareerInterestRepository interestRepository,
        StudentRepository studentRepository
    ) {
        this.interestRepository = interestRepository;
        this.studentRepository = studentRepository;
    }

    // Get all interests belonging to one student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getStudentInterests(
        @PathVariable Integer studentId
    ) {
        if (!studentRepository.existsById(studentId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Student not found");
        }

        List<CareerInterest> interests =
            interestRepository.findByStudentId(studentId);

        return ResponseEntity.ok(interests);
    }

    // Add a career interest
    @PostMapping("/student/{studentId}")
    public ResponseEntity<?> addInterest(
        @PathVariable Integer studentId,
        @RequestBody CareerInterest request
    ) {
        if (!studentRepository.existsById(studentId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Student not found");
        }

        if (request.getInterestName() == null ||
            request.getInterestName().trim().isEmpty()) {
            return ResponseEntity.badRequest()
                .body("Interest name is required");
        }

        String interestName = request.getInterestName().trim();

        if (interestName.length() > 150) {
            return ResponseEntity.badRequest()
                .body("Interest name cannot exceed 150 characters");
        }

        if (interestRepository.existsByStudentIdAndInterestNameIgnoreCase(
            studentId, interestName
        )) {
            return ResponseEntity.badRequest()
                .body("This career interest already exists");
        }

        CareerInterest interest = new CareerInterest();
        interest.setStudentId(studentId);
        interest.setInterestName(interestName);

        return ResponseEntity.status(HttpStatus.CREATED)
            .body(interestRepository.save(interest));
    }

    // Update a student's own interest
    @PutMapping("/{interestId}/student/{studentId}")
    public ResponseEntity<?> updateInterest(
        @PathVariable Integer interestId,
        @PathVariable Integer studentId,
        @RequestBody CareerInterest request
    ) {
        CareerInterest interest = interestRepository
            .findByInterestIdAndStudentId(interestId, studentId)
            .orElse(null);

        if (interest == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Career interest not found for this student");
        }

        if (request.getInterestName() == null ||
            request.getInterestName().trim().isEmpty()) {
            return ResponseEntity.badRequest()
                .body("Interest name is required");
        }

        String interestName = request.getInterestName().trim();

        if (interestName.length() > 150) {
            return ResponseEntity.badRequest()
                .body("Interest name cannot exceed 150 characters");
        }

        if (interestRepository.existsByStudentIdAndInterestNameIgnoreCase(
            studentId, interestName
        ) && !interest.getInterestName().equalsIgnoreCase(interestName)) {
            return ResponseEntity.badRequest()
                .body("This career interest already exists");
        }

        interest.setInterestName(interestName);

        return ResponseEntity.ok(interestRepository.save(interest));
    }

    // Delete a student's own interest
    @DeleteMapping("/{interestId}/student/{studentId}")
    public ResponseEntity<?> deleteInterest(
        @PathVariable Integer interestId,
        @PathVariable Integer studentId
    ) {
        CareerInterest interest = interestRepository
            .findByInterestIdAndStudentId(interestId, studentId)
            .orElse(null);

        if (interest == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Career interest not found for this student");
        }

        interestRepository.delete(interest);

        return ResponseEntity.ok("Career interest deleted successfully");
    }
}
