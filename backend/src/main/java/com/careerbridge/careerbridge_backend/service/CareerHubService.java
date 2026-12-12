package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.CreateCareerRoadmapRequest;
import com.careerbridge.careerbridge_backend.entity.*;
import com.careerbridge.careerbridge_backend.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@Service
public class CareerHubService {

    private static final long MAX_RESUME_BYTES = 5L * 1024L * 1024L;

    private final StudentRepository studentRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final SkillRepository skillRepository;
    private final StudentCustomSkillRepository customSkillRepository;
    private final EducationRepository educationRepository;
    private final ProjectRepository projectRepository;
    private final CareerInterestRepository careerInterestRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final CareerRoadmapRepository roadmapRepository;
    private final CareerRoadmapTaskRepository taskRepository;
    private final CareerHubAIService aiService;
    private final ObjectMapper objectMapper;

    public CareerHubService(
            StudentRepository studentRepository,
            StudentSkillRepository studentSkillRepository,
            SkillRepository skillRepository,
            StudentCustomSkillRepository customSkillRepository,
            EducationRepository educationRepository,
            ProjectRepository projectRepository,
            CareerInterestRepository careerInterestRepository,
            ResumeAnalysisRepository resumeAnalysisRepository,
            CareerRoadmapRepository roadmapRepository,
            CareerRoadmapTaskRepository taskRepository,
            CareerHubAIService aiService,
            ObjectMapper objectMapper) {
        this.studentRepository = studentRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.skillRepository = skillRepository;
        this.customSkillRepository = customSkillRepository;
        this.educationRepository = educationRepository;
        this.projectRepository = projectRepository;
        this.careerInterestRepository = careerInterestRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.roadmapRepository = roadmapRepository;
        this.taskRepository = taskRepository;
        this.aiService = aiService;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Map<String, Object> analyzeResume(Integer studentId, MultipartFile file) {
        requireStudent(studentId);
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a PDF resume.");
        }
        if (file.getSize() > MAX_RESUME_BYTES) {
            throw new IllegalArgumentException("Resume must not exceed 5 MB.");
        }

        String originalName = Optional.ofNullable(file.getOriginalFilename()).orElse("resume.pdf");
        if (!originalName.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new IllegalArgumentException("Resume Analyser currently accepts PDF files only.");
        }

        try {
            byte[] bytes = file.getBytes();
            if (bytes.length < 5 || !new String(bytes, 0, 5, java.nio.charset.StandardCharsets.US_ASCII)
                    .equals("%PDF-")) {
                throw new IllegalArgumentException("The selected file is not a valid PDF.");
            }

            String resumeText;
            try (PDDocument document = Loader.loadPDF(bytes)) {
                if (document.isEncrypted()) {
                    throw new IllegalArgumentException("Password-protected PDFs are not supported.");
                }
                resumeText = new PDFTextStripper().getText(document);
            }

            if (resumeText == null || resumeText.isBlank()) {
                throw new IllegalArgumentException(
                        "No selectable text was found in this PDF. Please upload a text-based PDF."
                );
            }

            String limitedText = resumeText.length() > 18000
                    ? resumeText.substring(0, 18000) : resumeText;

            JsonNode analysis = aiService.analyzeResume(buildStudentContext(studentId), limitedText);
            int score = Math.max(0, Math.min(100, analysis.path("score").asInt(0)));

            ResumeAnalysis record = new ResumeAnalysis();
            record.setStudentId(studentId);
            record.setFileName(safeFileName(originalName));
            record.setScore(score);
            record.setAnalysisJson(objectMapper.writeValueAsString(analysis));
            ResumeAnalysis saved = resumeAnalysisRepository.save(record);

            return resumeAnalysisResponse(saved);
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to read the PDF. Please try another file.");
        }
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getResumeAnalyses(Integer studentId) {
        requireStudent(studentId);
        return resumeAnalysisRepository.findByStudentIdOrderByCreatedAtDesc(studentId)
                .stream().map(this::resumeAnalysisResponse).toList();
    }

    @Transactional
    public Map<String, Object> createRoadmap(Integer studentId, CreateCareerRoadmapRequest request) {
        requireStudent(studentId);
        if (request == null || request.targetRole() == null || request.targetRole().isBlank()) {
            throw new IllegalArgumentException("Please enter your target role.");
        }

        String targetRole = request.targetRole().trim();
        if (targetRole.length() > 150) {
            throw new IllegalArgumentException("Target role must be 150 characters or fewer.");
        }

        int duration = request.durationWeeks() == null ? 8 : request.durationWeeks();
        if (duration != 4 && duration != 8 && duration != 12 && duration != 16) {
            throw new IllegalArgumentException("Choose a roadmap duration of 4, 8, 12, or 16 weeks.");
        }

        JsonNode generated = aiService.generateRoadmap(
                buildStudentContext(studentId), targetRole, duration);
        JsonNode weeks = generated.path("weeks");
        if (!weeks.isArray() || weeks.isEmpty()) {
            throw new IllegalStateException("The AI did not return a usable roadmap. Please try again.");
        }

        CareerRoadmap roadmap = new CareerRoadmap();
        roadmap.setStudentId(studentId);
        roadmap.setTargetRole(targetRole);
        roadmap.setDurationWeeks(duration);
        roadmap.setOverview(generated.path("overview").asText("A personalized career preparation plan."));
        CareerRoadmap savedRoadmap = roadmapRepository.save(roadmap);

        List<CareerRoadmapTask> tasks = new ArrayList<>();
        int fallbackWeek = 1;
        for (JsonNode week : weeks) {
            int weekNumber = week.path("week").asInt(fallbackWeek);
            String weekTitle = safeText(week.path("title").asText("Week " + weekNumber), 180);
            JsonNode weekTasks = week.path("tasks");
            if (weekTasks.isArray()) {
                for (JsonNode taskNode : weekTasks) {
                    String title = safeText(taskNode.path("title").asText("Practice task"), 220);
                    String description = safeText(taskNode.path("description").asText("Complete this learning activity."), 4000);
                    if (title.isBlank()) continue;

                    CareerRoadmapTask task = new CareerRoadmapTask();
                    task.setRoadmapId(savedRoadmap.getRoadmapId());
                    task.setWeekNumber(Math.max(1, Math.min(duration, weekNumber)));
                    task.setWeekTitle(weekTitle);
                    task.setTaskTitle(title);
                    task.setDescription(description);
                    task.setStatus("PENDING");
                    tasks.add(task);
                }
            }
            fallbackWeek++;
        }

        if (tasks.isEmpty()) {
            throw new IllegalStateException("The AI roadmap contained no tasks. Please try again.");
        }

        taskRepository.saveAll(tasks);
        return getRoadmap(studentId, savedRoadmap.getRoadmapId());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRoadmaps(Integer studentId) {
        requireStudent(studentId);
        return roadmapRepository.findByStudentIdOrderByCreatedAtDesc(studentId)
                .stream().map(this::roadmapSummary).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getRoadmap(Integer studentId, Integer roadmapId) {
        CareerRoadmap roadmap = roadmapRepository
                .findByRoadmapIdAndStudentId(roadmapId, studentId)
                .orElseThrow(() -> new NoSuchElementException("Roadmap not found."));

        List<CareerRoadmapTask> tasks =
                taskRepository.findByRoadmapIdOrderByWeekNumberAscTaskIdAsc(roadmapId);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("roadmapId", roadmap.getRoadmapId());
        result.put("studentId", roadmap.getStudentId());
        result.put("targetRole", roadmap.getTargetRole());
        result.put("durationWeeks", roadmap.getDurationWeeks());
        result.put("overview", roadmap.getOverview());
        result.put("createdAt", roadmap.getCreatedAt());
        result.put("tasks", tasks.stream().map(this::taskResponse).toList());
        result.put("totalTasks", tasks.size());
        result.put("completedTasks", tasks.stream()
                .filter(task -> "COMPLETED".equals(task.getStatus())).count());
        return result;
    }

    @Transactional
    public Map<String, Object> updateTask(Integer studentId, Integer taskId, Boolean completed) {
        if (completed == null) {
            throw new IllegalArgumentException("Task completion value is required.");
        }

        CareerRoadmapTask task = taskRepository.findById(taskId)
                .orElseThrow(() -> new NoSuchElementException("Roadmap task not found."));
        roadmapRepository.findByRoadmapIdAndStudentId(task.getRoadmapId(), studentId)
                .orElseThrow(() -> new NoSuchElementException("Roadmap task not found."));

        task.setStatus(completed ? "COMPLETED" : "PENDING");
        taskRepository.save(task);
        return getRoadmap(studentId, task.getRoadmapId());
    }

    private void requireStudent(Integer studentId) {
        if (studentId == null || !studentRepository.existsById(studentId)) {
            throw new NoSuchElementException("Student not found.");
        }
    }

    private String buildStudentContext(Integer studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new NoSuchElementException("Student not found."));

        StringBuilder context = new StringBuilder();
        context.append("Academic branch ID: ").append(student.getBranchId()).append('\n');
        context.append("CGPA: ").append(student.getCgpa()).append('\n');

        List<String> skills = new ArrayList<>();
        studentSkillRepository.findByIdStudentId(studentId).forEach(link ->
                skillRepository.findById(link.getId().getSkillId())
                        .ifPresent(skill -> skills.add(skill.getSkillName())));
        customSkillRepository.findByStudentId(studentId)
                .forEach(skill -> skills.add(skill.getSkillName()));
        context.append("Current skills: ").append(skills.isEmpty() ? "Not provided" : String.join(", ", skills)).append('\n');

        context.append("Education:\n");
        educationRepository.findByStudentId(studentId).forEach(education ->
                context.append("- ").append(education.getEducationLevel())
                        .append(", ").append(education.getInstitution())
                        .append(", passing year ").append(education.getPassingYear())
                        .append(", CGPA ").append(education.getCgpa())
                        .append(", percentage ").append(education.getPercentage()).append('\n'));

        context.append("Projects:\n");
        projectRepository.findByStudentId(studentId).forEach(project ->
                context.append("- ").append(project.getProjectTitle())
                        .append(": ").append(project.getDescription())
                        .append(". Technologies: ").append(project.getTechnologiesUsed()).append('\n'));

        List<String> interests = careerInterestRepository.findByStudentId(studentId)
                .stream().map(CareerInterest::getInterestName).toList();
        context.append("Career interests: ")
                .append(interests.isEmpty() ? "Not provided" : String.join(", ", interests));

        return context.length() > 10000 ? context.substring(0, 10000) : context.toString();
    }

    private Map<String, Object> resumeAnalysisResponse(ResumeAnalysis analysis) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("analysisId", analysis.getAnalysisId());
        result.put("fileName", analysis.getFileName());
        result.put("score", analysis.getScore());
        result.put("analysisJson", analysis.getAnalysisJson());
        result.put("createdAt", analysis.getCreatedAt());
        return result;
    }

    private Map<String, Object> roadmapSummary(CareerRoadmap roadmap) {
        List<CareerRoadmapTask> tasks =
                taskRepository.findByRoadmapIdOrderByWeekNumberAscTaskIdAsc(roadmap.getRoadmapId());
        long completed = tasks.stream().filter(t -> "COMPLETED".equals(t.getStatus())).count();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("roadmapId", roadmap.getRoadmapId());
        result.put("targetRole", roadmap.getTargetRole());
        result.put("durationWeeks", roadmap.getDurationWeeks());
        result.put("overview", roadmap.getOverview());
        result.put("createdAt", roadmap.getCreatedAt());
        result.put("totalTasks", tasks.size());
        result.put("completedTasks", completed);
        return result;
    }

    private Map<String, Object> taskResponse(CareerRoadmapTask task) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("taskId", task.getTaskId());
        result.put("weekNumber", task.getWeekNumber());
        result.put("weekTitle", task.getWeekTitle());
        result.put("title", task.getTaskTitle());
        result.put("description", task.getDescription());
        result.put("completed", "COMPLETED".equals(task.getStatus()));
        return result;
    }

    private String safeFileName(String fileName) {
        String name = java.nio.file.Paths.get(fileName).getFileName().toString();
        return name.length() > 255 ? name.substring(name.length() - 255) : name;
    }

    private String safeText(String value, int maxLength) {
        if (value == null) return "";
        String cleaned = value.replaceAll("[\\u0000-\\u001F]", " ").trim();
        return cleaned.length() > maxLength ? cleaned.substring(0, maxLength) : cleaned;
    }
}
