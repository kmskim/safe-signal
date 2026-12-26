package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.safesignal.domain.MemberDTO;

@Mapper
public interface FriendMapper {
	
	// 친구코드로 회원 찾기(번호, 아이디, 이름, 코드만)
	MemberDTO findMemberByCode(String friendCode);
	
	
	// memberNum이 friendNum을 친구로 갖고 있는지 (0 또는 1)
	int countFriend(@Param("memberNum") Long memberNum, @Param("friendNum") Long friendNum);
	
	// 친구 한 방향 저장(이미 있으면 아무 일도 안 함)
	int insertFriend(@Param("memberNum") Long memberNum, @Param("friendNum") Long friendNum);
}
