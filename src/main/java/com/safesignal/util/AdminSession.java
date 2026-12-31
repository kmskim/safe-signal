package com.safesignal.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.safesignal.domain.MemberDTO;
import jakarta.servlet.http.HttpSession;

public class AdminSession {

    public static void requireAdmin(HttpSession session) {
        Object value = session.getAttribute(LoginSession.KEY);
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다");
        }
        MemberDTO m = (MemberDTO) value;
        if (!"ADMIN".equalsIgnoreCase(m.getRole())) {        // getRole()은 MemberDTO의 실제 getter 이름에 맞출 것
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "관리자만 사용할 수 있습니다");
        }
    }
}