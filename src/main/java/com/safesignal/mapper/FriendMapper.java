package com.safesignal.mapper;

import java.util.List;
import java.util.Map;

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
	
	// 내 친구 목록(이름, 친구코드, 안전 상태, 위치 공유 여부, 친구 된 날짜)
	List<Map<String,Object>> findFriends(@Param("memberNum") Long memberNum);
	
	// 내 안전 상태 저장(SAFE: 안전해요, HELP: 도와주세요)
	int updateSafety(@Param("memberNum") Long memberNum, @Param("status") String status);
	
	// 내 안전 상태 읽기(상태, 바꾼 시각)
	Map<String, Object> findMySafety(@Param("memberNum") Long memberNum);
	
	// 친구 삭제(나->친구, 친구->나)
	int deleteFriend(@Param("memberNum") Long memberNum, @Param("friendNum") Long friendNum);
}
