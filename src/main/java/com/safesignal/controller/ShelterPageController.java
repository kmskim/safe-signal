package com.safesignal.controller;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

@Controller
public class ShelterPageController {
    @Value("${MAPTILER_KEY}")
    private String maptilerKey;

    @GetMapping("/shelter")
    public String shelter(Model model) {
        model.addAttribute("maptilerKey", maptilerKey);
        return "shelter/shelter";
    }
}
