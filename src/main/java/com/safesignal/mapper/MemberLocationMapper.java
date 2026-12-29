package com.safesignal.mapper;

import com.safesignal.domain.MemberLocationDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface MemberLocationMapper {
    // 회원의 저장된 위치 조회 (없으면 null)
    MemberLocationDto findLocation(@Param("memberId") long memberId);
    // 기존 행이 있으면 갱신 (영향받은 행 수 반환)
    int updateLocation(@Param("memberId") long memberId, @Param("lat") double lat, @Param("lng") double lng);
    // 행이 없을 때 새로 추가
    int insertLocation(@Param("memberId") long memberId, @Param("lat") double lat, @Param("lng") double lng);
}