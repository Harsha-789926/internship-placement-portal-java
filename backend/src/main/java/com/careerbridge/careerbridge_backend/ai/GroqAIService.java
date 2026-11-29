package com.careerbridge.careerbridge_backend.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import jakarta.annotation.PostConstruct;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Service
public class GroqAIService {

    @Value("${groq.api.key}")
    private String apiKey;

    @PostConstruct
public void checkGroqConfiguration() {
    String key = apiKey == null ? "" : apiKey.trim();

    System.out.println("========== GROQ CONFIG CHECK ==========");
    System.out.println("Key loaded: " + !key.isEmpty());
    System.out.println("Key starts with gsk_: " + key.startsWith("gsk_"));
    System.out.println("Key length: " + key.length());
    System.out.println("=======================================");
}

    @Value("${groq.api.url}")
    private String apiUrl;

    @Value("${groq.api.model}")
    private String model;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GroqAIService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
    }

    public String generateQuestions(String prompt) {

        if (apiKey == null || apiKey.isBlank()
                || "${GROQ_API_KEY}".equals(apiKey)) {
            throw new IllegalStateException(
                    "GROQ_API_KEY is not configured. Set it as an environment variable.");
        }

        if (model == null || model.isBlank()) {
            throw new IllegalStateException(
                    "groq.api.model is not configured.");
        }

        try {
            ObjectNode requestBody = objectMapper.createObjectNode();
            requestBody.put("model", model);
            requestBody.put("max_completion_tokens", 6000);

            ObjectNode responseFormat = requestBody.putObject("response_format");
            responseFormat.put("type", "json_object");

            var messages = requestBody.putArray("messages");

            ObjectNode systemMessage = messages.addObject();
            systemMessage.put("role", "system");
            systemMessage.put(
                    "content",
                    "You are a professional aptitude assessment author. "
                    + "Generate accurate, unambiguous and original questions. "
                    + "Every question must have exactly four distinct options. "
                    + "Exactly one option must be correct. "
                    + "Return only a valid JSON object without Markdown or code fences.");

            ObjectNode userMessage = messages.addObject();
            userMessage.put("role", "user");
            userMessage.put("content", prompt);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(90))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(
                            objectMapper.writeValueAsString(requestBody)))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException(
                        "Groq API returned HTTP " + response.statusCode()
                        + ". Response: " + response.body());
            }

            JsonNode responseJson = objectMapper.readTree(response.body());
            JsonNode content = responseJson.path("choices")
                    .path(0).path("message").path("content");

            if (content.isMissingNode() || content.isNull()
                    || content.asText().isBlank()) {
                throw new IllegalStateException(
                        "Groq returned an empty question-generation response.");
            }

            return content.asText();

        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(
                    "The Groq API request was interrupted.", exception);
        } catch (Exception exception) {
            if (exception instanceof IllegalStateException) {
                throw (IllegalStateException) exception;
            }
            throw new IllegalStateException(
                    "Could not generate aptitude questions with Groq: "
                    + exception.getMessage(), exception);
        }
    }
}
