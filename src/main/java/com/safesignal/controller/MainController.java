package com.safesignal.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class MainController {
    @Value("${MAPTILER_KEY}")
    private String maptilerKey;

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("maptilerKey", maptilerKey);
        return "home/index";
    }

    @GetMapping("/friend")
    public String friends() {
        return "friend/friends";
    }

    @GetMapping("/travel")
    public String trips() {
        return "travel/trips";
    }

    @GetMapping("/guide")
    public String guide() {
        return "guide/guide";
    }

    @GetMapping("/member/mypage")
    public String mypage() {
        return "member/mypage";
    }
}