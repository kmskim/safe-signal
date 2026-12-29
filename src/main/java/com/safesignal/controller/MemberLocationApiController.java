package com.safesignal.controller;

import com.safesignal.CurrentMember;
import com.safesignal.domain.MemberLocationDto;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.safesignal.mapper.MemberLocationMapper;

@RestController                                       // JSON을 응답하는 API 컨트롤러
@RequestMapping("/api/me/location")                   // 이 클래스의 기본 주소
@RequiredArgsConstructor                              // final 필드(mapper)를 생성자로 주입
public class MemberLocationApiController {

    private final MemberLocationMapper mapper;        // ← 'mapper'는 여기서 나옴 (member_location 테이블 접근)
    private final CurrentMember currentMember;                         // 추가 (import com.safesignal.config.CurrentMember)

    // 로그인한 회원의 id를 세션에서 꺼냄. 로그인 안 했으면 401
    // ⚠ "memberId"는 /member/login 에서 세션에 저장하는 키 이름과 같아야 함
    private Long requireMemberId(HttpSession session) {
        Object id = session.getAttribute("memberId");
        if (id == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return ((Number) id).longValue();
    }

    // GET /api/me/location : 저장된 내 위치 조회 (없으면 lat/lng가 null인 빈 객체)
    @GetMapping
    public MemberLocationDto get(HttpSession session) {
        MemberLocationDto d = mapper.findLocation(requireMemberId(session));
        return d != null ? d : new MemberLocationDto();
    }

    // PUT /api/me/location?lat=..&lng=.. : 내 위치 저장 ("위치 새로고침" 버튼을 눌렀을 때만 호출됨)
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void put(@RequestParam double lat, @RequestParam double lng, HttpSession session) {
        if (Math.abs(lat) > 90 || Math.abs(lng) > 180)            // 잘못된 좌표 차단
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        long memberId = requireMemberId(session);
        int n = mapper.updateLocation(memberId, lat, lng);        // 먼저 갱신 시도
        if (n == 0) mapper.insertLocation(memberId, lat, lng);    // 행이 없으면 새로 추가
    }
}