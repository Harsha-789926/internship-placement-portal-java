package com.careerbridge.careerbridge_backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Service
public class CareerHubAIService {

    @Value("${groq.api.key:}")
    private String apiKey;

    @Value("${groq.api.url:https://api.groq.com/openai/v1/chat/completions}")
    private String apiUrl;

    @Value("${groq.api.model:openai/gpt-oss-20b}")
    private String model;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public CareerHubAIService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .build();
    }

    public JsonNode analyzeResume(String profileContext, String resumeText) {
        String prompt = """
                Review this student's resume for internship and entry-level placement readiness.
                Use the student profile only as context. Do not invent experience, qualifications,
                certifications, achievements, or skills that are not present in the resume.
                Return one JSON object with exactly these keys:
                {
                  "score": integer from 0 to 100,
                  "summary": "short overall assessment",
                  "strengths": ["specific evidence-based strength"],
                  "improvements": ["specific, actionable improvement"],
                  "skillsDetected": ["skill explicitly supported by the resume"],
                  "missingSections": ["important resume section that appears absent"]
                }
                Give constructive, practical feedback. If information is absent, say it is absent.
                Do not include Markdown fences or text outside JSON.

                STUDENT PROFILE:
                %s

                RESUME TEXT:
                %s
                """.formatted(profileContext, resumeText);

        return requestJson(
                "You are an experienced university placement resume reviewer. Return valid JSON only.",
                prompt,
                1800
        );
    }

    public JsonNode generateRoadmap(String profileContext, String targetRole, int durationWeeks) {
        String prompt = """
                Create a practical, personalized learning roadmap for a university student preparing
                for the target role. Use the profile to identify current strengths and gaps.
                Do not assume the student already knows a skill unless it is in the profile.
                Return one JSON object with exactly these keys:
                {
                  "overview": "short explanation of the roadmap",
                  "weeks": [
                    {
                      "week": 1,
                      "title": "week theme",
                      "tasks": [
                        {
                          "title": "clear task title",
                          "description": "specific work and a measurable completion outcome"
                        }
                      ]
                    }
                  ]
                }
                Return exactly %d week objects, numbered 1 through %d in order.
                Include 2 or 3 achievable tasks per week. Order topics from foundations to practice
                to portfolio/interview preparation. Avoid made-up URLs, course links, or certifications.
                Do not include Markdown fences or text outside JSON.

                TARGET ROLE: %s

                STUDENT PROFILE:
                %s
                """.formatted(durationWeeks, durationWeeks, targetRole, profileContext);

        return requestJson(
                "You are a practical career mentor who creates realistic student learning plans. Return valid JSON only.",
                prompt,
                5000
        );
    }

    private JsonNode requestJson(String systemPrompt, String userPrompt, int maxTokens) {
        if (apiKey == null || apiKey.isBlank() || "${GROQ_API_KEY}".equals(apiKey)) {
            throw new IllegalStateException(
                    "Groq API key is not configured. Set GROQ_API_KEY and restart the backend."
            );
        }

        try {
            ObjectNode body = objectMapper.createObjectNode();
            body.put("model", model);
            body.put("max_completion_tokens", maxTokens);
            body.put("temperature", 0.2);
            ObjectNode format = body.putObject("response_format");
            format.put("type", "json_object");

            ArrayNode messages = body.putArray("messages");
            ObjectNode system = messages.addObject();
            system.put("role", "system");
            system.put("content", systemPrompt);
            ObjectNode user = messages.addObject();
            user.put("role", "user");
            user.put("content", userPrompt);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofSeconds(120))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .POST(HttpRequest.BodyPublishers.ofString(
                            objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> response = httpClient.send(
                    request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException(
                        "Groq request failed with HTTP " + response.statusCode()
                                + ". Check the API key, model, and Groq account limits."
                );
            }

            JsonNode responseJson = objectMapper.readTree(response.body());
            String content = responseJson.path("choices").path(0)
                    .path("message").path("content").asText("");

            if (content.isBlank()) {
                throw new IllegalStateException("Groq returned an empty response. Please try again.");
            }

            String cleaned = content.trim();
            if (cleaned.startsWith("```")) {
                cleaned = cleaned.replaceFirst("^```(?:json)?\\s*", "");
                cleaned = cleaned.replaceFirst("\\s*```$", "");
            }

            return objectMapper.readTree(cleaned);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("The AI request was interrupted. Please try again.");
        } catch (IllegalStateException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "Unable to generate the AI response. Please try again later."
            );
        }
    }
}
