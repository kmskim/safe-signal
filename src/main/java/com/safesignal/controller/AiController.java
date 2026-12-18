package com.safesignal.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.AiRequestDTO;
import com.safesignal.domain.AiResponseDTO;
import com.safesignal.service.AiService;

@RestController
public class AiController {

    private final AiService aiService;


    // 생성자 주입
    public AiController(AiService aiService) {

        this.aiService = aiService;

    }


    // 서버 연결 테스트
    @GetMapping("/api/ai/test")
    public String test() {

        return "AI 서버 연결 성공!";

    }


    // AI 채팅 요청 처리
    @PostMapping("/api/ai/chat")
    public AiResponseDTO chat(
            @RequestBody AiRequestDTO request) {

        // 사용자 질문 가져오기
        String message = request.getMessage();

        // Service에 답변 요청
        String language = request.getLanguage();

        String answer = aiService.getAnswer(message, language);

        // 응답 DTO 생성
        AiResponseDTO response = new AiResponseDTO();

        response.setAnswer(answer);

        return response;

    }

}