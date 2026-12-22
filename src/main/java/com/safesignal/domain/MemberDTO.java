package com.safesignal.domain;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MemberDTO {

    // ===== member 테이블 컬럼 =====
    private Long memberNum;                  // member_num   번호표 (PK, 자동 증가)
    private String memberId;                 // member_id    로그인 아이디
    private String passwordHash;             // password_hash 암호화된 비밀번호
    private String nickname;                 // nickname 닉네임
    private String email;                    // email (선택)
    private String friendCode;               // friend_code 친구 추가용 8자리 코드
    private String role;                     // role 권한 
    private String lang;                     // lang 화면 언어
    private String regionCode;               // region_code 거주*체류 지역. 알림 대상 판단
    private String alertYn;                  // alert_yn 재난 알림 수신
    private String locationShareYn;          // location_share_yn 친구에게 위치 공유 동의
    private LocalDateTime locationAgreedAt;  // location_agreed_at 마지막으로 동의한 시각
    private String safetyStatus;             // safety_status 안전확인/확인중/구조요청. NULL = 미등록
    private LocalDateTime safetyUpdatedAt;   // safety_updated_at 안전상태 변경 시각
    private LocalDateTime createdAt;         // created_at 가입 시각
    private LocalDateTime updatedAt;         // updated_at 수정 시각(UPDATE 때 직접 갱신)
    
    // ===== 화면에서만 받는 값 (DB 저장 X) =====
    private String password;                 // 입력한 비밀번호 원문
    private String passwordConfirm;          // 비밀번호 확인
}