package com.safesignal.service;

import java.util.List;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.safesignal.domain.QuakeDto;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class DisasterScheduler {

    private final QuakeApiService quakeApiService;
    private final DisasterService disasterService;

    @Scheduled(initialDelay = 10_000, fixedDelay = 60_000)		//완성되면60초로변경.
    public void collect() {
        log.info("[수집 시작] thread={}", Thread.currentThread().getName());
        try {
            List<QuakeDto> list = quakeApiService.fetchQuakes();
            int newCount = disasterService.saveAll(list);
            log.info("[수집 완료] 받아온 {}건, 신규 {}건", list.size(), newCount);
        } catch (Exception e) {
            log.error("[수집 실패] {}", e.getMessage(), e);
        }
    }
}