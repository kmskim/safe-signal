package com.safesignal.controller;

import java.util.HashMap;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.MemberDTO;
import com.safesignal.service.MemberService;

import jakarta.servlet.http.HttpSession;

@RestController
@RequestMapping("/member")
public class MemberController {

    public static final String LOGIN_MEMBER = "loginMember";  // 세션에 저장할 이름

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    // 회원가입 (팝업에서 fetch로 호출)
    @PostMapping("/join")
    public Map<String, Object> join(@ModelAttribute MemberDTO member) {
        String error = memberService.join(member);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }
        return Map.of("ok", true);
    }

    // 로그인
    @PostMapping("/login")
    public Map<String, Object> login(@RequestParam(name = "memberId", required = false) String memberId,
                                     @RequestParam(name = "password", required = false) String password,
                                     HttpSession session) {
        MemberDTO member = memberService.login(memberId, password);
        if (member == null) {
            return Map.of("ok", false, "message", "아이디 또는 비밀번호가 맞지 않아요.");
        }
        session.setAttribute(LOGIN_MEMBER, member);   // 세션에 로그인 정보 저장
        return Map.of("ok", true, "nickname", member.getNickname());
    }

    // 로그아웃
    @PostMapping("/logout")
    public Map<String, Object> logout(HttpSession session) {
        session.invalidate();                          // 세션 전체 삭제
        return Map.of("ok", true);
    }

    // 지금 로그인 상태인지 확인 (새로고침했을 때 화면 상태 맞추기용)
    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {
        MemberDTO member = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        Map<String, Object> result = new HashMap<>();
        result.put("loggedIn", member != null);
        if (member != null) {
            result.put("memberId", member.getMemberId());
            result.put("nickname", member.getNickname());
        }
        return result;
    }
}