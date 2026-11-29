
package com.careerbridge.careerbridge_backend.dto;

import java.util.List;

public class AptitudeTestSubmissionRequest {

    private List<AptitudeAnswerRequest> answers;

    public AptitudeTestSubmissionRequest() {
    }

    public AptitudeTestSubmissionRequest(List<AptitudeAnswerRequest> answers) {
        this.answers = answers;
    }

    public List<AptitudeAnswerRequest> getAnswers() {
        return answers;
    }

    public void setAnswers(List<AptitudeAnswerRequest> answers) {
        this.answers = answers;
    }
}
