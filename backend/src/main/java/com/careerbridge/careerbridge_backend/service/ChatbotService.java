package com.careerbridge.careerbridge_backend.service;

import com.careerbridge.careerbridge_backend.dto.ChatbotMessageRequest;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;

@Service
public class ChatbotService {

    @Value("${groq.api.key:}")
    private String apiKey;

    @Value("${groq.api.url:https://api.groq.com/openai/v1/chat/completions}")
    private String apiUrl;

    @Value("${groq.api.model:openai/gpt-oss-20b}")
    private String model;

    private final ObjectMapper mapper;
    private final HttpClient httpClient;

    public ChatbotService(ObjectMapper mapper) {
        this.mapper = mapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public String reply(ChatbotMessageRequest input) {
        if (apiKey == null || apiKey.isBlank() || "${GROQ_API_KEY}".equals(apiKey)) {
            throw new IllegalStateException("Groq API key is not configured. Set GROQ_API_KEY and restart the backend.");
        }
        if (input == null || input.getMessage() == null || input.getMessage().isBlank()) {
            throw new IllegalArgumentException("Please enter a message.");
        }
        String userMessage = input.getMessage().trim();
        if (userMessage.length() > 2000) {
            throw new IllegalArgumentException("Please keep each message under 2,000 characters.");
        }

        try {
            ObjectNode body = mapper.createObjectNode();
            body.put("model", model);
            body.put("temperature", 0.5);
            body.put("max_completion_tokens", 700);

            var messages = body.putArray("messages");
            ObjectNode system = messages.addObject();
            system.put("role", "system");
            system.put("content", buildSystemPrompt(input));

            List<ChatbotMessageRequest.ChatHistoryMessage> history = input.getHistory();
            if (history != null) {
                int start = Math.max(0, history.size() - 8);
                for (int i = start; i < history.size(); i++) {
                    var item = history.get(i);
                    if (item == null || item.getContent() == null) continue;
                    String role = item.getRole();
                    if (!"user".equals(role) && !"assistant".equals(role)) continue;
                    String content = item.getContent().trim();
                    if (!content.isEmpty() && content.length() <= 2000) {
                        ObjectNode historyMessage = messages.addObject();
                        historyMessage.put("role", role);
                        historyMessage.put("content", content);
                    }
                }
            }

            ObjectNode current = messages.addObject();
            current.put("role", "user");
            current.put("content", userMessage);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(45))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Groq request failed (HTTP "
                        + response.statusCode() + "). Check the API key, model and Groq account limits.");
            }

            JsonNode json = mapper.readTree(response.body());
            String answer = json.path("choices").path(0)
                    .path("message").path("content").asText("");

            if (answer.isBlank()) {
                throw new IllegalStateException("Groq returned an empty response. Please try again.");
            }
            return answer.trim();

        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("The chatbot request was interrupted. Please try again.");
        } catch (Exception e) {
            if (e instanceof IllegalArgumentException || e instanceof IllegalStateException) throw (RuntimeException) e;
            throw new IllegalStateException("Unable to contact Groq right now. Please try again.");
        }
    }

    private String buildSystemPrompt(ChatbotMessageRequest input) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are CareerBridge Assistant, a friendly career and placement chatbot inside a student internship and placement portal. ")
              .append("Help with internships, job applications, resumes, interview preparation, aptitude practice, skills, projects, career planning, and how to use CareerBridge. ")
              .append("Give clear, practical, concise answers with steps when useful. ")
              .append("Do not claim to access live student records, jobs, applications, or portal data unless it is explicitly provided in this conversation. ")
              .append("Never ask for passwords, API keys, OTPs, or sensitive personal information. ")
              .append("If asked about a portal feature you cannot verify, say so and guide the student to the relevant dashboard section. ")
              .append("Do not invent job openings, placement statistics, deadlines, or application statuses. ");
        if (input.getStudentName() != null && !input.getStudentName().isBlank()) {
            prompt.append("\nStudent first/name context: ").append(safeContext(input.getStudentName(), 100));
        }
        if (input.getBranch() != null && !input.getBranch().isBlank()) {
            prompt.append("\nStudent branch context: ").append(safeContext(input.getBranch(), 100));
        }
        if (input.getSkills() != null && !input.getSkills().isBlank()) {
            prompt.append("\nStudent skills context: ").append(safeContext(input.getSkills(), 500));
        }
        return prompt.toString();
    }

    private String safeContext(String value, int max) {
        String cleaned = value.replaceAll("[\\r\\n]", " ").trim();
        return cleaned.substring(0, Math.min(cleaned.length(), max));
    }
}
