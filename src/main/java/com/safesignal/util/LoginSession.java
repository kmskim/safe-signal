package com.safesignal.util;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.safesignal.domain.MemberDTO;

import jakarta.servlet.http.HttpSession;

public class LoginSession {

	public static final String KEY = "loginMember";

	public static Long requireMemberNum(HttpSession session) {
	    Object value = session.getAttribute(KEY);
	    if (value == null) {
	        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다");
	    }
	    return ((MemberDTO) value).getMemberNum();
	}
}