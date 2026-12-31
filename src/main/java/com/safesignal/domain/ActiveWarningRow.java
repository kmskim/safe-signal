package com.safesignal.domain;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class ActiveWarningRow {
    private Long disasterId;
    private String rawLevel;     // 경보 코드 (예: "03")
    private String regionCode;   // 도도부현 코드 (예: "08")
}