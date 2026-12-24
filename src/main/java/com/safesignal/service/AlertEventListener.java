package com.safesignal.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import com.safesignal.event.NewDisasterEvent;
import com.safesignal.mapper.AlertMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class AlertEventListener {

    private final AlertMapper alertMapper;

    @Value("${safesignal.alert.min-severity:1}")
    private int minSeverity;

    @Async("alertExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onNewDisaster(NewDisasterEvent event) {
        log.info("[알림 처리 시작] thread={}, disasterId={}",
                Thread.currentThread().getName(), event.disasterId());

        int count = alertMapper.insertAlertsForDisaster(event.disasterId(), minSeverity);

        log.info("[알림 처리 완료] disasterId={}, 알림 {}명 생성", event.disasterId(), count);
    }
}