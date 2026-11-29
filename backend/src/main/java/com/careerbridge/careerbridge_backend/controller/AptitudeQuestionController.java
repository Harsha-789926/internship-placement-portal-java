
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import com.careerbridge.careerbridge_backend.service.AptitudeQuestionService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/aptitude-questions")
@CrossOrigin(origins = "http://localhost:5173")
public class AptitudeQuestionController {

    private final AptitudeQuestionService aptitudeQuestionService;

    public AptitudeQuestionController(
            AptitudeQuestionService aptitudeQuestionService) {

        this.aptitudeQuestionService = aptitudeQuestionService;
    }

    // Add a question to an aptitude test
    @PostMapping
    public ResponseEntity<?> addQuestion(
            @RequestBody AptitudeQuestion question) {

        try {
            AptitudeQuestion savedQuestion =
                    aptitudeQuestionService.addQuestion(question);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedQuestion);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get all questions belonging to a test
    @GetMapping("/test/{testId}")
    public ResponseEntity<List<AptitudeQuestion>> getQuestionsByTestId(
            @PathVariable Integer testId) {

        List<AptitudeQuestion> questions =
                aptitudeQuestionService.getQuestionsByTestId(testId);

        return ResponseEntity.ok(questions);
    }

    // Get a question by its ID
    @GetMapping("/{questionId}")
    public ResponseEntity<?> getQuestionById(
            @PathVariable Integer questionId) {

        try {
            AptitudeQuestion question =
                    aptitudeQuestionService.getQuestionById(questionId);

            return ResponseEntity.ok(question);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // Update an existing question
    @PutMapping("/{questionId}")
    public ResponseEntity<?> updateQuestion(
            @PathVariable Integer questionId,
            @RequestBody AptitudeQuestion updatedQuestion) {

        try {
            AptitudeQuestion question =
                    aptitudeQuestionService.updateQuestion(
                            questionId,
                            updatedQuestion
                    );

            return ResponseEntity.ok(question);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Delete one question
    @DeleteMapping("/{questionId}")
    public ResponseEntity<?> deleteQuestion(
            @PathVariable Integer questionId) {

        try {
            aptitudeQuestionService.deleteQuestion(questionId);

            return ResponseEntity.ok(
                    "Question deleted successfully."
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(e.getMessage());
        }
    }

    // Delete all questions belonging to a test
    @DeleteMapping("/test/{testId}")
    public ResponseEntity<String> deleteQuestionsByTestId(
            @PathVariable Integer testId) {

        aptitudeQuestionService.deleteQuestionsByTestId(testId);

        return ResponseEntity.ok(
                "All questions for the test deleted successfully."
        );
    }
}
