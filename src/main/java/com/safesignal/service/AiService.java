package com.safesignal.service;

import org.springframework.stereotype.Service;

@Service
public class AiService {

    public String getAnswer(String message) {

        String apiKey = System.getenv("GEMINI_API_KEY");

        if (apiKey == null || apiKey.isBlank()) {

            return "API Key가 등록되지 않았습니다.";

        }

        return "API Key 인식 성공! 받은 질문: " + message;

    }

}