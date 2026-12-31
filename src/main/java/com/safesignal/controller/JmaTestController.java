package com.safesignal.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import com.safesignal.service.JmaWarningService;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class JmaTestController {

    private final JmaWarningService jmaWarningService;

    // DB에 저장하지 않고 파싱 결과만 보여줌
    @GetMapping("/test/jma")
    public Map<String, Object> dryRun() {
        JmaWarningService.Parsed p = jmaWarningService.fetchActive();
        return Map.of("reports", p.reportCount(), "activeCount", p.active().size(), "active", p.active());
    }
}