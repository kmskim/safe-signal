package com.safesignal.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class JmaWarningScheduler {

    private final JmaWarningService jmaWarningService;

    @Scheduled(initialDelay = 20_000, fixedDelay = 60_000)
    public void run() {
        try {
            jmaWarningService.sync();
        } catch (Exception e) {
            log.error("[경보 동기화 실패] {}", e.getMessage(), e);   // 다음 주기에 다시 시도
        }
    }
}