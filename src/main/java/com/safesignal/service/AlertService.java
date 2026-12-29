package com.safesignal.service;

import java.util.List;
import org.springframework.stereotype.Service;

import com.safesignal.domain.AlertResponse;
import com.safesignal.mapper.AlertMapper;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AlertService {

    private final AlertMapper alertMapper;

    public List<AlertResponse> getAlerts(Long memberNum, Long afterId, int limit) {
        return alertMapper.selectAlerts(memberNum, afterId, Math.min(limit, 50));
    }

    public int unreadCount(Long memberNum) {
        return alertMapper.countUnread(memberNum);
    }

    public void read(Long alertId, Long memberNum) {
        alertMapper.markRead(alertId, memberNum);
    }

    public void readAll(Long memberNum) {
        alertMapper.markAllRead(memberNum);
    }
}