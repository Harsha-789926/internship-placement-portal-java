
package com.careerbridge.careerbridge_backend.service;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.apache.poi.ss.usermodel.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.careerbridge.careerbridge_backend.dto.BulkStudentUploadResponse;
import com.careerbridge.careerbridge_backend.entity.Branch;
import com.careerbridge.careerbridge_backend.entity.Student;
import com.careerbridge.careerbridge_backend.repository.BranchRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

@Service
public class BulkStudentUploadService {

    private final StudentRepository studentRepository;
    private final BranchRepository branchRepository;
    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public BulkStudentUploadService(
            StudentRepository studentRepository,
            BranchRepository branchRepository) {
        this.studentRepository = studentRepository;
        this.branchRepository = branchRepository;
    }

    @Transactional
    public BulkStudentUploadResponse uploadStudents(MultipartFile file) {

        List<String> messages = new ArrayList<>();
        int successful = 0;
        int failed = 0;
        int totalRows = 0;

        if (file == null || file.isEmpty()) {
            throw new RuntimeException("Please select an Excel file");
        }

        String filename = file.getOriginalFilename();

        if (filename == null ||
                !(filename.toLowerCase().endsWith(".xlsx")
                || filename.toLowerCase().endsWith(".xls"))) {
            throw new RuntimeException(
                    "Only .xlsx and .xls Excel files are supported");
        }

        try (InputStream inputStream = file.getInputStream();
             Workbook workbook = WorkbookFactory.create(inputStream)) {

            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter();

            if (sheet.getPhysicalNumberOfRows() < 2) {
                throw new RuntimeException(
                        "Excel file must contain a header and at least one student row");
            }

            // Expected columns:
            // Student ID, Name, Email, Initial Password, CGPA, Branch ID

            for (int rowIndex = 1;
                 rowIndex <= sheet.getLastRowNum();
                 rowIndex++) {

                Row row = sheet.getRow(rowIndex);

                if (row == null || isEmptyRow(row, formatter)) {
                    continue;
                }

                totalRows++;

                try {
                    String studentIdText =
                            formatter.formatCellValue(row.getCell(0)).trim();

                    String name =
                            formatter.formatCellValue(row.getCell(1)).trim();

                    String email =
                            formatter.formatCellValue(row.getCell(2))
                                    .trim().toLowerCase();

                    String password =
                            formatter.formatCellValue(row.getCell(3)).trim();

                    String cgpaText =
                            formatter.formatCellValue(row.getCell(4)).trim();

                    String branchIdText =
                            formatter.formatCellValue(row.getCell(5)).trim();

                    if (studentIdText.isEmpty()
                            || name.isEmpty()
                            || email.isEmpty()
                            || password.isEmpty()
                            || cgpaText.isEmpty()
                            || branchIdText.isEmpty()) {
                        throw new RuntimeException(
                                "All six columns are required");
                    }

                    int studentId = new BigDecimal(studentIdText).intValueExact();
                    int branchId = new BigDecimal(branchIdText).intValueExact();

                    BigDecimal cgpa = new BigDecimal(cgpaText);

                    if (studentId <= 0) {
                        throw new RuntimeException(
                                "Student ID must be positive");
                    }

                    if (!email.matches(
                            "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
                        throw new RuntimeException(
                                "Invalid email address");
                    }

                    if (password.length() < 8) {
                        throw new RuntimeException(
                                "Password must contain at least 8 characters");
                    }

                    if (cgpa.compareTo(BigDecimal.ZERO) < 0
                            || cgpa.compareTo(new BigDecimal("10.00")) > 0) {
                        throw new RuntimeException(
                                "CGPA must be between 0 and 10");
                    }

                    if (studentRepository.existsById(studentId)) {
                        throw new RuntimeException(
                                "Student ID already exists");
                    }

                    if (studentRepository.existsByEmail(email)) {
                        throw new RuntimeException(
                                "Email already registered");
                    }

                    Branch branch = branchRepository.findById(branchId)
                            .orElseThrow(() ->
                                    new RuntimeException("Invalid Branch ID"));

                    Student student = new Student();

                    student.setStudentId(studentId);
                    student.setName(name);
                    student.setEmail(email);
                    student.setPassword(passwordEncoder.encode(password));
                    student.setCgpa(cgpa);
                    student.setBranchId(branch.getBranchId());
                    student.setResumePath(null);

                    studentRepository.save(student);

                    successful++;

                    messages.add(
                            "Row " + (rowIndex + 1)
                            + ": Student " + studentId
                            + " created successfully");

                } catch (Exception exception) {
                    failed++;

                    messages.add(
                            "Row " + (rowIndex + 1)
                            + ": " + exception.getMessage());
                }
            }

        } catch (RuntimeException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new RuntimeException(
                    "Unable to read Excel file. Please check its format");
        }

        return new BulkStudentUploadResponse(
                totalRows,
                successful,
                failed,
                messages
        );
    }

    private boolean isEmptyRow(Row row, DataFormatter formatter) {
        for (int i = 0; i < 6; i++) {
            String value = formatter.formatCellValue(row.getCell(i));
            if (value != null && !value.trim().isEmpty()) {
                return false;
            }
        }
        return true;
    }
}
