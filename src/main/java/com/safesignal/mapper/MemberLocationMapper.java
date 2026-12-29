package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface MemberLocationMapper {
	
	/**
	 * 회원가입 떄 위치 한 줄 저장
	 * - 위도*경도가 있으면 : 회원 번호 + 위도 + 경도 저장
	 * - 없으면(null) : 회원 번호만 저장 -> 위도*경도는 Default 값 시부야역 고정
	 * - updated_at는 DB 기본값(지금 시간)
	 */
	
	int insertLocation(@Param("memberNum") Long memberNum,
						@Param("latitude") Double latitude,
						@Param("longitude") Double longitude);
}
