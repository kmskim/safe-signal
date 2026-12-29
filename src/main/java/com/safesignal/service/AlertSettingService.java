package com.safesignal.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.safesignal.mapper.AlertSettingMapper;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AlertSettingService {

    private final AlertSettingMapper alertSettingMapper;

    public String getAlertYn(Long memberNum) {
        String yn = alertSettingMapper.selectAlertYn(memberNum);
        if (yn == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "회원을 찾을 수 없습니다");
        }
        return yn;
    }

    public void updateAlertYn(Long memberNum, String alertYn) {
        // DB에도 CHECK가 있지만, 사용자에게 알기 쉬운 에러를 주려고 먼저 검사
        if (!"Y".equals(alertYn) && !"N".equals(alertYn)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "alertYn은 Y 또는 N이어야 합니다");
        }
        if (alertSettingMapper.updateAlertYn(memberNum, alertYn) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "회원을 찾을 수 없습니다");
        }
    }
}