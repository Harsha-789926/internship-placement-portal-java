
package com.careerbridge.careerbridge_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.careerbridge.careerbridge_backend.dto.BulkStudentUploadResponse;
import com.careerbridge.careerbridge_backend.service.BulkStudentUploadService;

@RestController
@RequestMapping("/api/admin/students")
public class BulkStudentUploadController {

    private final BulkStudentUploadService uploadService;

    public BulkStudentUploadController(
            BulkStudentUploadService uploadService) {
        this.uploadService = uploadService;
    }

    @PostMapping(
            value = "/bulk-upload",
            consumes = "multipart/form-data")
    public ResponseEntity<BulkStudentUploadResponse> uploadStudents(
            @RequestParam("file") MultipartFile file) {

        return ResponseEntity.ok(
                uploadService.uploadStudents(file));
    }
}
