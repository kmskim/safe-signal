package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.safesignal.domain.MemberLocationDto;

@Mapper
public interface MemberLocationMapper {

    // 회원의 저장된 위치 조회 (없으면 null)
    MemberLocationDto findLocation(@Param("memberId") long memberId);

    // 기존 행이 있으면 갱신 (영향받은 행 수 반환)
    int updateLocation(@Param("memberId") long memberId, @Param("lat") double lat, @Param("lng") double lng);
    /** 안녕하세요
    /**
     * 행이 없을 때 새로 추가 (회원가입 때 사용)
     * - lat, lng가 둘 다 있으면: 회원 번호 + 위도 + 경도 저장
     * - 없으면(null): 회원 번호만 저장 → 위도·경도는 DB 기본값(시부야역)
     * - updated_at은 DB 기본값(지금 시간)
     * 위치가 없을 수 있어서 Long, Double(대문자)로 받음
     */
    int insertLocation(@Param("memberId") Long memberId, @Param("lat") Double lat, @Param("lng") Double lng);
}