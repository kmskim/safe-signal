package com.safesignal.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.*;
import com.safesignal.domain.AlertSettingRequest;
import com.safesignal.service.AlertSettingService;
import com.safesignal.util.LoginSession;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/alert-settings")
@RequiredArgsConstructor
public class AlertSettingController {

    private final AlertSettingService alertSettingService;

    @GetMapping
    public Map<String, String> get(HttpSession session) {
        Long memberNum = LoginSession.requireMemberNum(session);
        return Map.of("alertYn", alertSettingService.getAlertYn(memberNum));
    }

    @PutMapping
    public Map<String, String> update(HttpSession session,
                                      @RequestBody AlertSettingRequest request) {
        Long memberNum = LoginSession.requireMemberNum(session);
        alertSettingService.updateAlertYn(memberNum, request.alertYn());
        return Map.of("alertYn", request.alertYn());
    }
}