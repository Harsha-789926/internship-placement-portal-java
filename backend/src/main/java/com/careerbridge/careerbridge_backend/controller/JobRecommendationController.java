
package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.dto.JobRecommendationResponse;
import com.careerbridge.careerbridge_backend.service.JobRecommendationService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
@CrossOrigin(origins = "http://localhost:5173")
public class JobRecommendationController {

    private final JobRecommendationService recommendationService;

    public JobRecommendationController(
            JobRecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    // Get eligible job recommendations for a student.
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<JobRecommendationResponse>> getRecommendations(
            @PathVariable Integer studentId) {

        List<JobRecommendationResponse> recommendations =
                recommendationService.getRecommendations(studentId);

        return ResponseEntity.ok(recommendations);
    }
}
