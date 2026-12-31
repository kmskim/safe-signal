package com.safesignal.domain;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class AlertResponse {
    private Long alertId;
    private Long disasterId;
    private String readYn;
    private LocalDateTime createdAt;
    // 아래는 disaster 테이블과 조인해서 가져오는 내용
    private String title;
    private String epicenterName;
    private Double magnitude;
    private Integer severity;
    private String tsunamiInfo;
    private LocalDateTime occurredAt;
    private String disasterType;
    private String lang;
    private String regionName;
    private String localScale;
    private String detail;
    private String message;
    private String source;
}