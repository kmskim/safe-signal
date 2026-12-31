package com.safesignal.controller;

import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import com.safesignal.domain.DrillRequest;
import com.safesignal.domain.DrillStatus;
import com.safesignal.domain.RegionOption;
import com.safesignal.service.AdminDrillService;
import com.safesignal.util.AdminSession;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminDrillController {

    private final AdminDrillService adminDrillService;

    @GetMapping("/regions")
    public List<RegionOption> regions(HttpSession session) {
        AdminSession.requireAdmin(session);
        return adminDrillService.regions();
    }

    @GetMapping("/drill")
    public Map<String, Object> status(HttpSession session) {
        AdminSession.requireAdmin(session);
        DrillStatus s = adminDrillService.status();
        if (s == null) return Map.of("active", false);
        return Map.of("active", true, "disasterId", s.getDisasterId(),
                      "title", s.getTitle(), "sent", s.getSent());
    }

    @PostMapping("/drill")
    public Map<String, Object> start(HttpSession session, @RequestBody DrillRequest request) {
        AdminSession.requireAdmin(session);
        AdminDrillService.StartResult r = adminDrillService.start(request);
        return Map.of("disasterId", r.disasterId(), "title", r.title(), "sent", r.sent());
    }

    @PostMapping("/drill/end")
    public Map<String, Object> end(HttpSession session) {
        AdminSession.requireAdmin(session);
        return Map.of("ended", adminDrillService.end());
    }
}