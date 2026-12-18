package com.safesignal.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AiController {

    @GetMapping("/api/ai/test")
    public String test() {

        return "AI 서버 연결 성공!";

    }
}