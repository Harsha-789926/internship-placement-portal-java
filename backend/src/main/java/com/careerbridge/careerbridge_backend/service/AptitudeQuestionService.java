
package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.entity.AptitudeQuestion;
import com.careerbridge.careerbridge_backend.repository.AptitudeQuestionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AptitudeQuestionService {

    private final AptitudeQuestionRepository aptitudeQuestionRepository;

    public AptitudeQuestionService(
            AptitudeQuestionRepository aptitudeQuestionRepository) {
        this.aptitudeQuestionRepository = aptitudeQuestionRepository;
    }

    @Transactional
    public AptitudeQuestion addQuestion(AptitudeQuestion question) {

        if (question.getTestId() == null) {
            throw new IllegalArgumentException("Test ID is required.");
        }

        validateQuestion(question);

        List<AptitudeQuestion> existingQuestions =
                aptitudeQuestionRepository.findByTestIdOrderByQuestionNumberAsc(
                        question.getTestId()
                );

        question.setQuestionNumber(existingQuestions.size() + 1);

        return aptitudeQuestionRepository.save(question);
    }

    public List<AptitudeQuestion> getQuestionsByTestId(Integer testId) {

        return aptitudeQuestionRepository
                .findByTestIdOrderByQuestionNumberAsc(testId);
    }

    public AptitudeQuestion getQuestionById(Integer questionId) {

        return aptitudeQuestionRepository.findById(questionId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Question not found."
                ));
    }

    @Transactional
    public AptitudeQuestion updateQuestion(
            Integer questionId,
            AptitudeQuestion updatedQuestion) {

        AptitudeQuestion existingQuestion = getQuestionById(questionId);

        validateQuestion(updatedQuestion);

        existingQuestion.setCategory(updatedQuestion.getCategory());
        existingQuestion.setDifficultyLevel(
                updatedQuestion.getDifficultyLevel()
        );
        existingQuestion.setQuestionText(updatedQuestion.getQuestionText());
        existingQuestion.setOptionA(updatedQuestion.getOptionA());
        existingQuestion.setOptionB(updatedQuestion.getOptionB());
        existingQuestion.setOptionC(updatedQuestion.getOptionC());
        existingQuestion.setOptionD(updatedQuestion.getOptionD());
        existingQuestion.setCorrectAnswer(updatedQuestion.getCorrectAnswer());
        existingQuestion.setMarks(updatedQuestion.getMarks());
        existingQuestion.setExplanation(updatedQuestion.getExplanation());

        return aptitudeQuestionRepository.save(existingQuestion);
    }

    @Transactional
    public void deleteQuestion(Integer questionId) {

        if (!aptitudeQuestionRepository.existsById(questionId)) {
            throw new IllegalArgumentException("Question not found.");
        }

        aptitudeQuestionRepository.deleteById(questionId);
    }

    @Transactional
    public void deleteQuestionsByTestId(Integer testId) {

        aptitudeQuestionRepository.deleteByTestId(testId);
    }

    private void validateQuestion(AptitudeQuestion question) {

        if (question.getQuestionText() == null
                || question.getQuestionText().isBlank()) {
            throw new IllegalArgumentException(
                    "Question text is required."
            );
        }

        if (question.getOptionA() == null || question.getOptionA().isBlank()
                || question.getOptionB() == null || question.getOptionB().isBlank()
                || question.getOptionC() == null || question.getOptionC().isBlank()
                || question.getOptionD() == null || question.getOptionD().isBlank()) {
            throw new IllegalArgumentException(
                    "All four options are required."
            );
        }

        if (question.getCorrectAnswer() == null
                || !question.getCorrectAnswer().matches("[A-D]")) {
            throw new IllegalArgumentException(
                    "Correct answer must be A, B, C, or D."
            );
        }

        if (question.getMarks() == null || question.getMarks() <= 0) {
            throw new IllegalArgumentException(
                    "Question marks must be greater than zero."
            );
        }
    }
}
