package com.safesignal.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class MainController {

    @GetMapping("/")
    public String home() {
        return "home/index";
    }

    @GetMapping("/shelter")
    public String shelter() {
        return "shelter/shelter";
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
