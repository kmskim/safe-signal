package com.safesignal.controller;

import java.time.format.DateTimeFormatter;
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
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy.MM.dd");
    private static final DateTimeFormatter DATETIME = DateTimeFormatter.ofPattern("yyyy.MM.dd HH:mm");

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    // 관리자인지 확인 (role 이 ADMIN 이면 관리자) - AdminController 에서도 같이 사용
    public static boolean isAdmin(MemberDTO member) {
        return member != null
            && member.getRole() != null
            && "ADMIN".equalsIgnoreCase(member.getRole().trim());
    }

    // 회원가입 (팝업에서 fetch로 호출)
    // latitude, longitude: 재난 알림 체크 후 위치를 허용했을 때만 옴 (없으면 기본 위치 시부야역)
    @PostMapping("/join")
    public Map<String, Object> join(@ModelAttribute MemberDTO member,
                                    @RequestParam(name = "latitude", required = false) Double latitude,
                                    @RequestParam(name = "longitude", required = false) Double longitude) {
        String error = memberService.join(member, latitude, longitude);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }
        return Map.of("ok", true);
    }

    // 로그인 (관리자면 admin: true 를 같이 보내서 화면이 /admin 으로 이동)
    @PostMapping("/login")
    public Map<String, Object> login(@RequestParam(name = "memberId", required = false) String memberId,
                                     @RequestParam(name = "password", required = false) String password,
                                     HttpSession session) {
        MemberDTO member = memberService.login(memberId, password);
        if (member == null) {
            return Map.of("ok", false, "message", "아이디 또는 비밀번호가 맞지 않아요.");
        }
        session.setAttribute(LOGIN_MEMBER, member);   // 세션에 로그인 정보 저장

        Map<String, Object> result = new HashMap<>();
        result.put("ok", true);
        result.put("nickname", member.getNickname());
        result.put("role", member.getRole() != null ? member.getRole().trim() : "USER");
        result.put("admin", isAdmin(member));
        return result;
    }

    // 로그아웃
    @PostMapping("/logout")
    public Map<String, Object> logout(HttpSession session) {
        session.invalidate();                          // 세션 전체 삭제
        return Map.of("ok", true);
    }

    // 지금 로그인 상태인지 확인 (헤더 표시용)
    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {
        MemberDTO member = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        Map<String, Object> result = new HashMap<>();
        result.put("loggedIn", member != null);
        if (member != null) {
            result.put("memberId", member.getMemberId());
            result.put("nickname", member.getNickname());
            result.put("role", member.getRole() != null ? member.getRole().trim() : "USER");
            result.put("admin", isAdmin(member));
        }
        return result;
    }

    // 마이페이지: 로그인한 회원의 최신 정보 (DB에서 다시 조회)
    @GetMapping("/info")
    public Map<String, Object> info(HttpSession session) {
        Map<String, Object> result = new HashMap<>();
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            result.put("loggedIn", false);
            return result;
        }

        MemberDTO m = memberService.getMember(login.getMemberId());
        if (m == null) {                 // DB에서 지워진 회원이면 세션도 정리
            session.invalidate();
            result.put("loggedIn", false);
            return result;
        }

        result.put("loggedIn", true);
        result.put("memberId", m.getMemberId());
        result.put("nickname", m.getNickname());
        result.put("email", m.getEmail());
        result.put("friendCode", m.getFriendCode());
        result.put("lang", m.getLang());
        result.put("regionCode", m.getRegionCode() != null ? m.getRegionCode().trim() : null);
        result.put("regionName", memberService.getRegionName(m.getRegionCode(), m.getLang()));
        result.put("alertYn", m.getAlertYn());
        result.put("locationShareYn", m.getLocationShareYn());
        result.put("locationAgreedAt", m.getLocationAgreedAt() != null ? m.getLocationAgreedAt().format(DATETIME) : "");
        result.put("createdAt", m.getCreatedAt() != null ? m.getCreatedAt().format(DATE) : "");
        result.put("myLocation", memberService.getMyLocation(m.getMemberNum()));   // 저장된 위치 {lat, lng} (없으면 null)
        return result;
    }

    // 마이페이지: 현재 비밀번호가 맞는지 실시간 확인 (로그인한 본인 것만)
    @PostMapping("/check-password")
    public Map<String, Object> checkPassword(@RequestParam(name = "currentPassword", required = false) String currentPassword,
                                             HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }
        boolean match = memberService.checkPassword(login.getMemberId(), currentPassword);
        return Map.of("ok", true, "match", match);
    }

    // 마이페이지: 내 정보 수정 (비밀번호를 바꿨으면 저장 후 로그아웃)
    @PostMapping("/update")
    public Map<String, Object> update(@ModelAttribute MemberDTO form,
                                      @RequestParam(name = "currentPassword", required = false) String currentPassword,
                                      HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }

        // 서비스가 저장 후 비밀번호 원문을 지우기 때문에, 바꾸려는지 미리 확인해 둠
        boolean changePw = form.getPassword() != null && !form.getPassword().isBlank();

        String error = memberService.updateProfile(login.getMemberId(), form, currentPassword);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        // 비밀번호를 바꿨으면 → 세션 삭제 (새 비밀번호로 다시 로그인하게)
        if (changePw) {
            session.invalidate();
            return Map.of("ok", true, "passwordChanged", true);
        }

        // 비밀번호는 그대로면 → 세션 정보만 최신으로 바꿔서 로그인 유지
        MemberDTO fresh = memberService.getMember(login.getMemberId());
        session.setAttribute(LOGIN_MEMBER, fresh);
        return Map.of("ok", true, "passwordChanged", false, "nickname", fresh.getNickname());
    }

    // 마이페이지: 친구에게 위치 공유 (스위치 누르는 즉시 저장)
    @PostMapping("/location")
    public Map<String, Object> location(@RequestParam(name = "locationShareYn", required = false) String yn,
                                        HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }

        String error = memberService.updateLocationShare(login.getMemberId(), yn);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        MemberDTO fresh = memberService.getMember(login.getMemberId());
        session.setAttribute(LOGIN_MEMBER, fresh);
        return Map.of("ok", true,
                      "locationShareYn", fresh.getLocationShareYn(),
                      "locationAgreedAt", fresh.getLocationAgreedAt() != null ? fresh.getLocationAgreedAt().format(DATETIME) : "");
    }

    // 마이페이지: 재난 알림 수신 (알림 설정 '저장하기' 버튼)
    @PostMapping("/alert")
    public Map<String, Object> alert(@RequestParam(name = "alertYn", required = false) String yn,
                                     HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }

        String error = memberService.updateAlert(login.getMemberId(), yn);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        MemberDTO fresh = memberService.getMember(login.getMemberId());
        session.setAttribute(LOGIN_MEMBER, fresh);
        return Map.of("ok", true, "alertYn", fresh.getAlertYn());
    }

    // 마이페이지: 내 위치 갱신 ('위치정보 사용' 스위치를 켤 때)
    @PostMapping("/my-location")
    public Map<String, Object> myLocation(@RequestParam(name = "lat", required = false) Double lat,
                                          @RequestParam(name = "lng", required = false) Double lng,
                                          HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }

        String error = memberService.updateMyLocation(login.getMemberId(), lat, lng);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("ok", true);
        result.put("myLocation", memberService.getMyLocation(login.getMemberNum()));   // 갱신된 위치 {lat, lng}
        return result;
    }

    // 마이페이지: 회원탈퇴 (비밀번호 확인 후 삭제 → 세션 끝내기)
    @PostMapping("/withdraw")
    public Map<String, Object> withdraw(@RequestParam(name = "password", required = false) String password,
                                        HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "message", "로그인이 필요해요. 다시 로그인해 주세요.");
        }

        String error = memberService.withdraw(login.getMemberId(), password);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        session.invalidate();   // 탈퇴했으니 로그인 상태도 끝냄
        return Map.of("ok", true);
    }
}