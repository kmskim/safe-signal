package com.safesignal.domain;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class DisasterRegion {
    private Long disasterId;
    private String prefNameJa;   // API의 pref (예: 茨城県). region 테이블에서 코드로 바꿀 때 사용
    private String rawLevel;
    private Integer severity;
}