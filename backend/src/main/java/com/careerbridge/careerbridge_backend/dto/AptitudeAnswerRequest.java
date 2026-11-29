
package com.careerbridge.careerbridge_backend.dto;

public class AptitudeAnswerRequest {

    private Integer questionId;
    private String selectedAnswer;

    public AptitudeAnswerRequest() {
    }

    public AptitudeAnswerRequest(Integer questionId, String selectedAnswer) {
        this.questionId = questionId;
        this.selectedAnswer = selectedAnswer;
    }

    public Integer getQuestionId() {
        return questionId;
    }

    public void setQuestionId(Integer questionId) {
        this.questionId = questionId;
    }

    public String getSelectedAnswer() {
        return selectedAnswer;
    }

    public void setSelectedAnswer(String selectedAnswer) {
        this.selectedAnswer = selectedAnswer;
    }
}
