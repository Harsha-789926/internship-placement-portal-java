
package com.careerbridge.careerbridge_backend.dto;

import java.util.List;

public class BulkStudentUploadResponse {

    private int totalRows;
    private int successful;
    private int failed;
    private List<String> messages;

    public BulkStudentUploadResponse() {
    }

    public BulkStudentUploadResponse(
            int totalRows,
            int successful,
            int failed,
            List<String> messages) {
        this.totalRows = totalRows;
        this.successful = successful;
        this.failed = failed;
        this.messages = messages;
    }

    public int getTotalRows() {
        return totalRows;
    }

    public void setTotalRows(int totalRows) {
        this.totalRows = totalRows;
    }

    public int getSuccessful() {
        return successful;
    }

    public void setSuccessful(int successful) {
        this.successful = successful;
    }

    public int getFailed() {
        return failed;
    }

    public void setFailed(int failed) {
        this.failed = failed;
    }

    public List<String> getMessages() {
        return messages;
    }

    public void setMessages(List<String> messages) {
        this.messages = messages;
    }
}
