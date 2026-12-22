package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import com.safesignal.domain.MemberDTO;

@Mapper
public interface MemberMapper {

    // ===== 회원가입 =====
    int countByMemberId(String memberId);     // 아이디 중복 확인
    int countByEmail(String email);           // 이메일 중복 확인
    int countByFriendCode(String friendCode); // 친구코드 중복 확인
    int insertMember(MemberDTO member);       // 회원 저장

    // ===== 로그인 =====
    MemberDTO findByMemberId(String memberId); // 아이디로 회원 한 명 조회
}