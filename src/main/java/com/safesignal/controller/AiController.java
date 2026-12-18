package com.safesignal.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.AiRequestDTO;
import com.safesignal.domain.AiResponseDTO;

@RestController
public class AiController {

    // 서버 연결 테스트
    @GetMapping("/api/ai/test")
    public String test() {

        return "AI 서버 연결 성공!";
    }

    // AI 채팅 요청 처리
    @PostMapping("/api/ai/chat")
    public AiResponseDTO chat(
            @RequestBody AiRequestDTO request) {

        String message = request.getMessage();

        AiResponseDTO response = new AiResponseDTO();

        response.setAnswer("서버가 받은 질문: " + message);

        return response;
    }
}