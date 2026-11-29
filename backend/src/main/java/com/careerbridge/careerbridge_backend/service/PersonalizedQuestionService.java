
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.ai.GroqAIService;
import com.careerbridge.careerbridge_backend.entity.*;
import com.careerbridge.careerbridge_backend.repository.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class PersonalizedQuestionService {

    private static final Logger logger =
            LoggerFactory.getLogger(PersonalizedQuestionService.class);

    private final AptitudeTestAssignmentRepository assignmentRepository;
    private final ApplicationRepository applicationRepository;
    private final StudentRepository studentRepository;
    private final AptitudeTestRepository testRepository;
    private final JobRepository jobRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final StudentCustomSkillRepository studentCustomSkillRepository;
    private final JobSkillRepository jobSkillRepository;
    private final SkillRepository skillRepository;
    private final AssignmentAptitudeQuestionRepository questionRepository;
    private final GroqAIService groqAIService;
    private final ObjectMapper objectMapper;

    public PersonalizedQuestionService(
            AptitudeTestAssignmentRepository assignmentRepository,
            ApplicationRepository applicationRepository,
            StudentRepository studentRepository,
            AptitudeTestRepository testRepository,
            JobRepository jobRepository,
            StudentSkillRepository studentSkillRepository,
            StudentCustomSkillRepository studentCustomSkillRepository,
            JobSkillRepository jobSkillRepository,
            SkillRepository skillRepository,
            AssignmentAptitudeQuestionRepository questionRepository,
            GroqAIService groqAIService,
            ObjectMapper objectMapper) {

        this.assignmentRepository = assignmentRepository;
        this.applicationRepository = applicationRepository;
        this.studentRepository = studentRepository;
        this.testRepository = testRepository;
        this.jobRepository = jobRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.studentCustomSkillRepository = studentCustomSkillRepository;
        this.jobSkillRepository = jobSkillRepository;
        this.skillRepository = skillRepository;
        this.questionRepository = questionRepository;
        this.groqAIService = groqAIService;
        this.objectMapper = objectMapper;
    }

    public int generateForAssignment(Integer assignmentId) {

        if (assignmentId == null) {
            throw new IllegalArgumentException("Assignment ID is required.");
        }

        // Do not generate duplicate questions.
        List<AssignmentAptitudeQuestion> existing =
                questionRepository.findByAssignmentIdOrderByQuestionNumberAsc(
                        assignmentId);

        if (!existing.isEmpty()) {
            logger.info(
                    "Questions already exist for assignment {}. Skipping generation.",
                    assignmentId);
            return existing.size();
        }

        AptitudeTestAssignment assignment =
                assignmentRepository.findById(assignmentId)
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Assignment not found: " + assignmentId));

        Application application =
                applicationRepository.findById(assignment.getApplicationId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Application not found."));

        Student student =
                studentRepository.findById(application.getStudentId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Student not found."));

        AptitudeTest test =
                testRepository.findById(assignment.getTestId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Aptitude test not found."));

        Job job =
                jobRepository.findById(application.getJobId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Job not found."));

        int questionCount = test.getTotalQuestions();
        int totalMarks = test.getTotalMarks();

        if (questionCount <= 0) {
            throw new IllegalArgumentException(
                    "Test question count must be greater than zero.");
        }

        if (totalMarks < questionCount) {
            throw new IllegalArgumentException(
                    "Total marks must be at least equal to question count.");
        }

        // Retrieve student and job skills.
        Set<String> studentSkills =
                getStudentSkills(student.getStudentId());

        Set<String> requiredSkills =
                getJobSkills(job.getJobId());

        // TEMPORARY PERSONALIZATION DEBUG LOGS
        logger.info("========== PERSONALIZATION CHECK ==========");
        logger.info("Assignment ID: {}", assignmentId);
        logger.info("Student ID: {}", student.getStudentId());
        logger.info("Student CGPA: {}", student.getCgpa());
        logger.info("Student Skills: {}", studentSkills);
        logger.info("Job Title: {}", job.getTitle());
        logger.info("Job Skills: {}", requiredSkills);
        logger.info("============================================");

        // Build a prompt using the actual student and job profile.
        String prompt = buildPrompt(
                studentSkills,
                student.getCgpa() == null
                        ? "Not provided" : student.getCgpa().toString(),
                job,
                requiredSkills,
                test,
                questionCount,
                totalMarks
        );

        logger.info("Sending personalized question prompt to Groq for assignment {}",
                assignmentId);

        String response = groqAIService.generateQuestions(prompt);

        List<AssignmentAptitudeQuestion> questions =
                parseQuestions(
                        response,
                        assignmentId,
                        questionCount,
                        totalMarks,
                        test.getDifficultyLevel()
                );

        questionRepository.saveAll(questions);

        logger.info(
                "Generated {} personalized questions for assignment {}",
                questions.size(),
                assignmentId
        );

        return questions.size();
    }

    private Set<String> getStudentSkills(Integer studentId) {

        Set<String> skills = new LinkedHashSet<>();

        // Registered student skills.
        List<StudentSkill> registeredSkills =
                studentSkillRepository.findByIdStudentId(studentId);

        List<Integer> skillIds = registeredSkills.stream()
                .map(skill -> skill.getId().getSkillId())
                .toList();

        skillRepository.findAllById(skillIds)
                .forEach(skill -> skills.add(skill.getSkillName()));

        // Student-added custom skills.
        studentCustomSkillRepository.findByStudentId(studentId)
                .forEach(skill -> skills.add(skill.getSkillName()));

        return skills;
    }

    private Set<String> getJobSkills(Integer jobId) {

        Set<String> skills = new LinkedHashSet<>();

        List<JobSkill> jobSkills =
                jobSkillRepository.findByIdJobId(jobId);

        List<Integer> skillIds = jobSkills.stream()
                .map(skill -> skill.getId().getSkillId())
                .toList();

        skillRepository.findAllById(skillIds)
                .forEach(skill -> skills.add(skill.getSkillName()));

        return skills;
    }

    private String buildPrompt(
            Set<String> studentSkills,
            String cgpa,
            Job job,
            Set<String> requiredSkills,
            AptitudeTest test,
            int questionCount,
            int totalMarks) {

        StringBuilder prompt = new StringBuilder();

        prompt.append("You are generating a personalized placement aptitude assessment.\n");
        prompt.append("Your questions must be based on the individual student's profile and the specific job.\n\n");

        prompt.append("STUDENT PROFILE:\n");
        prompt.append("CGPA: ").append(cgpa).append("\n");
        prompt.append("Student skills: ")
                .append(studentSkills.isEmpty()
                        ? "Not provided" : studentSkills)
                .append("\n\n");

        prompt.append("JOB PROFILE:\n");
        prompt.append("Job title: ")
                .append(job.getTitle()).append("\n");

        prompt.append("Job description: ")
                .append(job.getDescription() == null
                        ? "Not provided" : job.getDescription())
                .append("\n");

        prompt.append("Required skills: ")
                .append(requiredSkills.isEmpty()
                        ? "Not specified" : requiredSkills)
                .append("\n\n");

        prompt.append("TEST SETTINGS:\n");
        prompt.append("Test title: ")
                .append(test.getTestTitle()).append("\n");

        prompt.append("Difficulty: ")
                .append(test.getDifficultyLevel()).append("\n");

        prompt.append("Instructions: ")
                .append(test.getInstructions() == null
                        ? "None" : test.getInstructions())
                .append("\n");

        prompt.append("Number of questions: ")
                .append(questionCount).append("\n");

        prompt.append("Total marks: ")
                .append(totalMarks).append("\n\n");

        prompt.append("PERSONALIZATION RULES:\n");

        prompt.append("1. Use the student's actual listed skills to personalize the assessment.\n");

        prompt.append("2. Do not invent skills that are not present in the student profile.\n");

        prompt.append("3. When student skills are available, approximately 40 percent of questions must test those skills.\n");

        prompt.append("4. Approximately 30 percent of questions must test the skills required by the job.\n");

        prompt.append("5. Approximately 20 percent must be practical, real-world problems relevant to the job role.\n");

        prompt.append("6. Approximately 10 percent must test general aptitude and logical reasoning.\n");

        prompt.append("7. If student skills are unavailable, use job requirements and job description as the primary basis for all technical questions.\n");

        prompt.append("8. Questions must be specific to the supplied skills and job. Avoid generic questions that could be used for every job.\n");

        prompt.append("9. Match the requested difficulty level.\n");

        prompt.append("10. Avoid duplicate questions and repeated concepts.\n");

        prompt.append("11. Each question must have exactly four distinct options: A, B, C and D.\n");

        prompt.append("12. Exactly one option must be correct.\n");

        prompt.append("13. Provide a clear explanation for the correct answer.\n");

        prompt.append("14. Return exactly the requested number of questions.\n\n");

        prompt.append("QUESTION DISTRIBUTION:\n");
        prompt.append("For ").append(questionCount)
                .append(" questions, distribute the categories as evenly as possible according to the percentages above.\n\n");

        prompt.append("OUTPUT FORMAT:\n");
        prompt.append("Return only valid JSON without Markdown or code fences.\n");

        prompt.append("""
                {
                  "questions": [
                    {
                      "category": "Student Skill / Job Requirement / Practical / General Aptitude",
                      "difficultyLevel": "Medium",
                      "questionText": "Question text",
                      "optionA": "Option A",
                      "optionB": "Option B",
                      "optionC": "Option C",
                      "optionD": "Option D",
                      "correctAnswer": "A",
                      "explanation": "Explanation"
                    }
                  ]
                }
                """);

        prompt.append("\nReturn exactly ")
                .append(questionCount)
                .append(" question objects.");

        return prompt.toString();
    }

    private List<AssignmentAptitudeQuestion> parseQuestions(
            String response,
            Integer assignmentId,
            int questionCount,
            int totalMarks,
            String defaultDifficulty) {

        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode questionsNode = root.path("questions");

            if (!questionsNode.isArray()
                    || questionsNode.size() != questionCount) {

                throw new IllegalArgumentException(
                        "Groq did not return the required number of questions.");
            }

            int baseMarks = totalMarks / questionCount;
            int remainingMarks = totalMarks % questionCount;

            List<AssignmentAptitudeQuestion> questions =
                    new ArrayList<>();

            for (int i = 0; i < questionCount; i++) {

                JsonNode item = questionsNode.get(i);

                String correctAnswer =
                        requiredText(item, "correctAnswer")
                                .toUpperCase();

                if (!correctAnswer.matches("[ABCD]")) {
                    throw new IllegalArgumentException(
                            "Invalid correct answer at question " + (i + 1));
                }

                String optionA = requiredText(item, "optionA");
                String optionB = requiredText(item, "optionB");
                String optionC = requiredText(item, "optionC");
                String optionD = requiredText(item, "optionD");

                if (Set.of(optionA, optionB, optionC, optionD).size() != 4) {
                    throw new IllegalArgumentException(
                            "Duplicate options at question " + (i + 1));
                }

                AssignmentAptitudeQuestion question =
                        new AssignmentAptitudeQuestion();

                question.setAssignmentId(assignmentId);
                question.setQuestionNumber(i + 1);

                question.setCategory(
                        optionalText(item, "category", "General"));

                question.setDifficultyLevel(
                        optionalText(
                                item,
                                "difficultyLevel",
                                defaultDifficulty
                        ));

                question.setQuestionText(
                        requiredText(item, "questionText"));

                question.setOptionA(optionA);
                question.setOptionB(optionB);
                question.setOptionC(optionC);
                question.setOptionD(optionD);

                question.setCorrectAnswer(correctAnswer);

                question.setMarks(
                        baseMarks + (i < remainingMarks ? 1 : 0));

                question.setExplanation(
                        optionalText(item, "explanation", null));

                questions.add(question);
            }

            return questions;

        } catch (Exception exception) {

            if (exception instanceof IllegalArgumentException) {
                throw (IllegalArgumentException) exception;
            }

            throw new IllegalArgumentException(
                    "Could not process Groq question response: "
                            + exception.getMessage(),
                    exception
            );
        }
    }

    private String requiredText(JsonNode node, String field) {

        JsonNode value = node.path(field);

        if (value.isMissingNode()
                || value.isNull()
                || value.asText().isBlank()) {

            throw new IllegalArgumentException(
                    "Missing required field: " + field);
        }

        return value.asText().trim();
    }

    private String optionalText(
            JsonNode node,
            String field,
            String defaultValue) {

        JsonNode value = node.path(field);

        if (value.isMissingNode()
                || value.isNull()
                || value.asText().isBlank()) {
            return defaultValue;
        }

        return value.asText().trim();
    }
}
