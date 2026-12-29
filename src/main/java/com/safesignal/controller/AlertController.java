package com.safesignal.controller;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import com.safesignal.domain.AlertResponse;
import com.safesignal.service.AlertService;
import com.safesignal.util.LoginSession;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    @GetMapping
    public List<AlertResponse> list(HttpSession session,
                                    @RequestParam(name = "limit", defaultValue = "20") int limit) {
        Long memberNum = LoginSession.requireMemberNum(session);
        return alertService.getAlerts(memberNum, null, limit);
    }

    @GetMapping("/new")
    public List<AlertResponse> fetchNew(HttpSession session,
                                        @RequestParam("afterId") Long afterId) {
        Long memberNum = LoginSession.requireMemberNum(session);
        return alertService.getAlerts(memberNum, afterId, 20);
    }

    @GetMapping("/unread-count")
    public Map<String, Integer> unreadCount(HttpSession session) {
        Long memberNum = LoginSession.requireMemberNum(session);
        return Map.of("count", alertService.unreadCount(memberNum));
    }

    @PostMapping("/{alertId}/read")
    public void read(HttpSession session, @PathVariable("alertId") Long alertId) {
        Long memberNum = LoginSession.requireMemberNum(session);
        alertService.read(alertId, memberNum);
    }

    @PostMapping("/read-all")
    public void readAll(HttpSession session) {
        Long memberNum = LoginSession.requireMemberNum(session);
        alertService.readAll(memberNum);
    }
}