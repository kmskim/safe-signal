package com.safesignal;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.safesignal.controller.MemberController;   // LOGIN_MEMBER 상수가 있는 컨트롤러 (실제 클래스명/패키지로)
import com.safesignal.domain.MemberDTO;                  // 실제 MemberDTO 패키지로 (Alt+Enter 자동 import)

@Component   // 스프링이 관리하는 객체로 등록 → 컨트롤러에서 주입받아 사용
public class CurrentMember {

    // 세션에 저장된 로그인 회원에서 member_id(숫자 PK)를 꺼냄. 로그인 안 했으면 401
    public long requireId(HttpSession session) {
        Object v = session.getAttribute(MemberController.LOGIN_MEMBER);   // 로그인 때 저장한 바로 그 키
        if (!(v instanceof MemberDTO member))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return member.getMemberNum();   // ⚠ member 테이블의 숫자 PK(bigint)를 돌려주는 getter여야 함 (아래 3번 확인)
    }
}