
package com.careerbridge.careerbridge_backend.service;

import org.springframework.stereotype.Component;

import java.util.Locale;

@Component
public class AptitudeCategoryDetector {

    public String detectCategory(String title, String description) {

        String text = ((title == null ? "" : title) + " "
                + (description == null ? "" : description))
                .toLowerCase(Locale.ROOT);

        // AI / Machine Learning
        if (containsAny(text,
                "ai/ml",
                "ai ml",
                "machine learning",
                "artificial intelligence",
                "deep learning",
                "nlp",
                "neural network")) {
            return "AI/ML";
        }

        // Cloud Computing
        if (containsAny(text,
                "cloud",
                "aws",
                "azure",
                "google cloud",
                "devops",
                "kubernetes",
                "docker")) {
            return "Cloud Computing";
        }

        // Testing and Quality Assurance
        if (containsAny(text,
                "qa",
                "quality assurance",
                "testing",
                "test automation",
                "selenium",
                "automation tester")) {
            return "Testing/QA";
        }

        // SQL and Data Analysis
        if (containsAny(text,
                "sql",
                "database",
                "data analyst",
                "data analysis",
                "power bi",
                "tableau",
                "data analytics")) {
            return "SQL & Data Analysis";
        }

        // Python
        if (containsAny(text,
                "python",
                "django",
                "flask",
                "pandas",
                "numpy")) {
            return "Python";
        }

        // Java
        if (containsAny(text,
                "java",
                "spring boot",
                "hibernate",
                "j2ee",
                "jsp",
                "servlet")) {
            return "JAVA";
        }

        // Web Development
        if (containsAny(text,
                "web developer",
                "web development",
                "frontend",
                "front-end",
                "react",
                "angular",
                "vue",
                "html",
                "css",
                "javascript",
                "node.js",
                "full stack")) {
            return "Web Development";
        }

        // Software Engineering
        if (containsAny(text,
                "software engineer",
                "software developer",
                "software development",
                "backend",
                "back-end",
                "programmer",
                "application developer")) {
            return "Software Engineering";
        }

        // Default category
        return "General Technical Aptitude";
    }

    private boolean containsAny(String text, String... keywords) {

        for (String keyword : keywords) {
            if (text.contains(keyword.toLowerCase(Locale.ROOT))) {
                return true;
            }
        }

        return false;
    }
}
