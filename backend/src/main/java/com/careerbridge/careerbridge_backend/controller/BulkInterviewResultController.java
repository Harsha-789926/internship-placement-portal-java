package com.careerbridge.careerbridge_backend.controller;

import com.careerbridge.careerbridge_backend.entity.Interview;
import com.careerbridge.careerbridge_backend.service.InterviewService;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpEntity;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.*;

@RestController
@RequestMapping("/api/interviews/bulk-results")
@CrossOrigin(origins = "*")
public class BulkInterviewResultController {
    private final InterviewService interviewService;
    public BulkInterviewResultController(InterviewService interviewService) { this.interviewService = interviewService; }

    // Download a blank Excel template. The preview endpoint reads Interview ID and Result;
    // the additional columns are included as helpful reference fields for recruiters.
    @GetMapping("/template")
    public ResponseEntity<StreamingResponseBody> downloadTemplate() {
        StreamingResponseBody stream = output -> {
            try (Workbook workbook = new XSSFWorkbook()) {
                Sheet sheet = workbook.createSheet("Interview Results");
                Row header = sheet.createRow(0);
                String[] columns = {"Interview ID", "Application ID", "Student ID", "Round Name", "Result"};
                for (int i = 0; i < columns.length; i++) {
                    header.createCell(i).setCellValue(columns[i]);
                    sheet.setColumnWidth(i, 22 * 256);
                }
                Row example = sheet.createRow(1);
                example.createCell(0).setCellValue("Enter Interview ID");
                example.createCell(4).setCellValue("Passed or Failed");
                workbook.write(output);
            }
        };
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=CareerBridge_Interview_Results_Template.xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(stream);
    }

    // Upload and validate workbook. Expected headers: Interview ID | Result.
    @PostMapping("/preview")
    public ResponseEntity<?> preview(@RequestParam("file") MultipartFile file) {
        try (InputStream in = file.getInputStream(); Workbook workbook = new XSSFWorkbook(in)) {
            Sheet sheet = workbook.getSheetAt(0);
            if (sheet == null || sheet.getLastRowNum() < 1) throw new IllegalArgumentException("Excel file has no result rows.");
            DataFormatter formatter = new DataFormatter();
            Row header = sheet.getRow(0);
            int idCol = -1, resultCol = -1;
            for (Cell c : header) {
                String h = formatter.formatCellValue(c).trim();
                if (h.equalsIgnoreCase("Interview ID")) idCol = c.getColumnIndex();
                if (h.equalsIgnoreCase("Result")) resultCol = c.getColumnIndex();
            }
            if (idCol < 0 || resultCol < 0) throw new IllegalArgumentException("Required columns: Interview ID and Result.");
            List<Map<String,Object>> rows = new ArrayList<>(); Set<Integer> seen = new HashSet<>();
            for (int i=1; i<=sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i); if (row == null) continue;
                String idText = formatter.formatCellValue(row.getCell(idCol)).trim();
                String result = formatter.formatCellValue(row.getCell(resultCol)).trim();
                if (idText.isBlank() && result.isBlank()) continue;
                int id = Integer.parseInt(idText);
                if (!seen.add(id)) throw new IllegalArgumentException("Duplicate Interview ID: " + id);
                if (!result.equalsIgnoreCase("Passed") && !result.equalsIgnoreCase("Failed")) throw new IllegalArgumentException("Row " + (i+1) + ": Result must be Passed or Failed.");
                Map<String,Object> item = new LinkedHashMap<>(); item.put("interviewId", id); item.put("result", result); rows.add(item);
            }
            if (rows.isEmpty()) throw new IllegalArgumentException("No valid result rows found.");
            return ResponseEntity.ok(Map.of("total", rows.size(), "rows", rows, "message", "Preview validated. Confirm by submitting these rows."));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage() == null ? "Unable to read Excel file" : e.getMessage())); }
    }

    // Confirm previewed rows. JSON: { recruiterCompanyId: 1, results: [{ interviewId: 10, result: "Passed" }] }
    @PostMapping("/confirm")
    public ResponseEntity<?> confirm(@RequestBody Map<String,Object> body) {
        try {
            Integer companyId = Integer.valueOf(body.get("recruiterCompanyId").toString());
            Object raw = body.get("results");
            if (!(raw instanceof List<?> list)) throw new IllegalArgumentException("Results list is required.");
            Map<Integer,String> results = new LinkedHashMap<>();
            for (Object obj : list) {
                if (!(obj instanceof Map<?,?> row)) throw new IllegalArgumentException("Invalid result row.");
                Integer id = Integer.valueOf(row.get("interviewId").toString());
                if (results.putIfAbsent(id, row.get("result").toString()) != null) throw new IllegalArgumentException("Duplicate Interview ID: " + id);
            }
            List<Interview> updated = interviewService.updateBulkInterviewResults(companyId, results);
            return ResponseEntity.ok(Map.of("updated", updated.size(), "interviews", updated));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage() == null ? "Unable to update results" : e.getMessage())); }
    }
}
