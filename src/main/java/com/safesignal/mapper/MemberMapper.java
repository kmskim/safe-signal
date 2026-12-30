package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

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
    
    // ===== 내 정보 수정 =====
    // ===== 나를 제외한 다른 사람이 같은 이메일을 사용하고 있는지 확인 (값이 2개라 @Param으로 이름 지정) ======
    int countByEmailExcept(@Param("email")String email, @Param("memberNum") Long memberNum);
    int updateProfile(MemberDTO member);
    int updatePassword(MemberDTO member);
    
    // ==== 위치정보 / 알림 설정 ====
    int updateLocationShare(MemberDTO member);
    int updateAlert(MemberDTO member);
    
    
    // ==== 회원탈퇴 ====
    // 회원 한 명 삭제 -> CASCADE로 friend, member_location, travel_spot
    // favorite_shelter, alert의 내 줄도 DB가 같이 지움
    int deleteMember(@Param("memberNum") Long memberNum);
    
    
}