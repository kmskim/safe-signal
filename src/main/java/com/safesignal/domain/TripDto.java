package com.safesignal.domain;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
public class TripDto {
    private Long id;              // spot_id
    private String spotName;      // 지역 이름 (예: 신주쿠구)
    private String regionCode;    // region 테이블 코드 (예: 13)
    private Double lat;           // 지역 대표 좌표 (선택)
    private Double lng;
    private LocalDate startDate;  // 여행 시작일
    private LocalDate endDate;    // 여행 종료일
    private String memo;          // 숙소 등 메모
}