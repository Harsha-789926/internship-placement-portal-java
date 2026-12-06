
package com.careerbridge.careerbridge_backend.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.careerbridge.careerbridge_backend.dto.AdminLoginRequest;
import com.careerbridge.careerbridge_backend.dto.AdminLoginResponse;
import com.careerbridge.careerbridge_backend.dto.AdminStudentCreateRequest;
import com.careerbridge.careerbridge_backend.dto.AdminStudentUpdateRequest;
import com.careerbridge.careerbridge_backend.dto.ApplicationResponse;
import com.careerbridge.careerbridge_backend.dto.CompanyResponse;
import com.careerbridge.careerbridge_backend.dto.StudentResponse;

import com.careerbridge.careerbridge_backend.entity.Admin;
import com.careerbridge.careerbridge_backend.entity.Application;
import com.careerbridge.careerbridge_backend.entity.Branch;
import com.careerbridge.careerbridge_backend.entity.Company;
import com.careerbridge.careerbridge_backend.entity.Student;

import com.careerbridge.careerbridge_backend.repository.AdminRepository;
import com.careerbridge.careerbridge_backend.repository.ApplicationRepository;
import com.careerbridge.careerbridge_backend.repository.BranchRepository;
import com.careerbridge.careerbridge_backend.repository.CompanyRepository;
import com.careerbridge.careerbridge_backend.repository.StudentRepository;

@Service
public class AdminService {

    private final AdminRepository adminRepository;
    private final CompanyRepository companyRepository;
    private final StudentRepository studentRepository;
    private final ApplicationRepository applicationRepository;
    private final BranchRepository branchRepository;
    private final NotificationService notificationService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AdminService(
            AdminRepository adminRepository,
            CompanyRepository companyRepository,
            StudentRepository studentRepository,
            ApplicationRepository applicationRepository,
            BranchRepository branchRepository,
            NotificationService notificationService) {

        this.adminRepository = adminRepository;
        this.companyRepository = companyRepository;
        this.studentRepository = studentRepository;
        this.applicationRepository = applicationRepository;
        this.branchRepository = branchRepository;
        this.notificationService = notificationService;
    }

    // Get all branches
    public List<Branch> getAllBranches() {
        return branchRepository.findAll();
    }

    // Admin Login
    public AdminLoginResponse login(AdminLoginRequest request) {

        Admin admin = adminRepository.findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException(
                                "Invalid admin email or password"));

        if (!admin.getPassword().equals(request.getPassword())) {
            throw new RuntimeException(
                    "Invalid admin email or password");
        }

        return new AdminLoginResponse(
                admin.getAdminId(),
                admin.getName(),
                admin.getEmail(),
                admin.getDepartment(),
                "Admin login successful"
        );
    }

    // Create Student Account
    @Transactional
    public StudentResponse createStudent(
            AdminStudentCreateRequest request) {

        if (studentRepository.existsById(request.getStudentId())) {
            throw new RuntimeException("Student ID already exists");
        }

        if (request.getEmail() == null ||
                request.getEmail().trim().isEmpty()) {
            throw new RuntimeException("Student email is required");
        }

        String email = request.getEmail().trim().toLowerCase();

        if (!email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new RuntimeException("Please enter a valid email address");
        }

        if (email.matches(".*@example\\.(com|org|net|edu)$")) {
            throw new RuntimeException(
                    "Please enter the student's real email address. Example domains cannot be used");
        }

        if (studentRepository.existsByEmail(email)) {
            throw new RuntimeException("Student email already exists");
        }

        Branch branch = branchRepository.findById(request.getBranchId())
                .orElseThrow(() ->
                        new RuntimeException("Invalid branch ID"));

        if (request.getCgpa().compareTo(
                new java.math.BigDecimal("0.00")) < 0
                || request.getCgpa().compareTo(
                new java.math.BigDecimal("10.00")) > 0) {

            throw new RuntimeException(
                    "CGPA must be between 0 and 10");
        }

        Student student = new Student();

        student.setStudentId(request.getStudentId());
        student.setName(request.getName().trim());
        student.setEmail(email);
        student.setPassword(
                passwordEncoder.encode(request.getPassword()));
        student.setCgpa(request.getCgpa());
        student.setBranchId(branch.getBranchId());
        student.setResumePath(null);

        Student savedStudent = studentRepository.save(student);

        return convertToStudentResponse(savedStudent);
    }

    // View All Companies
    public List<CompanyResponse> getAllCompanies() {

        return companyRepository.findAll()
                .stream()
                .map(this::convertToCompanyResponse)
                .collect(Collectors.toList());
    }

    // View Pending Companies
    public List<CompanyResponse> getPendingCompanies() {

        return companyRepository.findByVerificationStatus("Pending")
                .stream()
                .map(this::convertToCompanyResponse)
                .collect(Collectors.toList());
    }

    // Verify Company
    public CompanyResponse verifyCompany(Integer companyId) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() ->
                        new RuntimeException("Company not found"));

        company.setVerificationStatus("Verified");

        Company savedCompany = companyRepository.save(company);
        notificationService.createRecruiterNotification(
                savedCompany.getCompanyId(),
                "Company verification approved",
                "Your company account has been verified. You can now access recruiter features.",
                "COMPANY_VERIFICATION",
                savedCompany.getCompanyId()
        );

        return convertToCompanyResponse(savedCompany);
    }

    // Reject Company
    public CompanyResponse rejectCompany(Integer companyId) {

        Company company = companyRepository.findById(companyId)
                .orElseThrow(() ->
                        new RuntimeException("Company not found"));

        company.setVerificationStatus("Rejected");

        Company savedCompany = companyRepository.save(company);
        notificationService.createRecruiterNotification(
                savedCompany.getCompanyId(),
                "Company verification update",
                "Your company registration was not approved. Please contact the placement administration for details.",
                "COMPANY_VERIFICATION",
                savedCompany.getCompanyId()
        );

        return convertToCompanyResponse(savedCompany);
    }

    // Convert Company Entity into Response DTO
    private CompanyResponse convertToCompanyResponse(
            Company company) {

        CompanyResponse response = new CompanyResponse();

        response.setCompanyId(company.getCompanyId());
        response.setCompanyName(company.getCompanyName());
        response.setEmail(company.getEmail());
        response.setContactNo(company.getContactNo());
        response.setLocation(company.getLocation());
        response.setVerificationStatus(
                company.getVerificationStatus());

        return response;
    }

    // View All Students
    public List<StudentResponse> getAllStudents() {

        return studentRepository.findAll()
                .stream()
                .map(this::convertToStudentResponse)
                .collect(Collectors.toList());
    }

    // Update Student Details
    @Transactional
    public StudentResponse updateStudent(
            Integer studentId,
            AdminStudentUpdateRequest request) {

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() ->
                        new RuntimeException("Student not found"));

        if (request.getEmail() == null ||
                request.getEmail().trim().isEmpty()) {
            throw new RuntimeException("Student email is required");
        }

        String email = request.getEmail().trim().toLowerCase();

        if (!email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {
            throw new RuntimeException("Please enter a valid email address");
        }

        if (email.matches(".*@example\\.(com|org|net|edu)$")) {
            throw new RuntimeException(
                    "Example email domains cannot be used");
        }

        if (studentRepository.existsByEmailAndStudentIdNot(
                email, studentId)) {

            throw new RuntimeException(
                    "Email already registered by another student");
        }

        Branch branch = branchRepository.findById(request.getBranchId())
                .orElseThrow(() ->
                        new RuntimeException("Invalid branch ID"));

        student.setName(request.getName().trim());
        student.setEmail(email);
        student.setCgpa(request.getCgpa());
        student.setBranchId(branch.getBranchId());

        Student updatedStudent = studentRepository.save(student);

        return convertToStudentResponse(updatedStudent);
    }

    // Delete Student
    public String deleteStudent(Integer studentId) {

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() ->
                        new RuntimeException("Student not found"));

        if (applicationRepository.existsByStudentId(studentId)) {
            throw new RuntimeException(
                    "Cannot delete student because application records exist");
        }

        studentRepository.delete(student);

        return "Student deleted successfully";
    }

    // Convert Student Entity into Response DTO
    private StudentResponse convertToStudentResponse(
            Student student) {

        return new StudentResponse(
                student.getStudentId(),
                student.getName(),
                student.getEmail(),
                student.getCgpa(),
                student.getResumePath(),
                student.getBranchId()
        );
    }

    // View All Applications
    public List<ApplicationResponse> getAllApplications() {

        return applicationRepository.findAll()
                .stream()
                .map(this::convertToApplicationResponse)
                .collect(Collectors.toList());
    }

    // Update Application Status
    public ApplicationResponse updateApplicationStatus(
            Integer applicationId,
            String status) {

        List<String> allowedStatuses = List.of(
                "Applied",
                "Shortlisted",
                "Rejected",
                "Selected"
        );

        if (status == null ||
                !allowedStatuses.contains(status.trim())) {

            throw new RuntimeException(
                    "Invalid status. Allowed values: Applied, Shortlisted, Rejected, Selected");
        }

        Application application = applicationRepository
                .findById(applicationId)
                .orElseThrow(() ->
                        new RuntimeException("Application not found"));

        application.setStatus(status.trim());

        Application updatedApplication =
                applicationRepository.save(application);

        return convertToApplicationResponse(updatedApplication);
    }

    // Convert Application Entity into Response DTO
    private ApplicationResponse convertToApplicationResponse(
            Application application) {

        ApplicationResponse response = new ApplicationResponse();

        response.setApplicationId(application.getApplicationId());
        response.setStudentId(application.getStudentId());
        response.setJobId(application.getJobId());
        response.setStatus(application.getStatus());
        response.setAppliedDate(application.getAppliedDate());

        return response;
    }
}
