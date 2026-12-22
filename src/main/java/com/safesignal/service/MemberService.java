package com.safesignal.service;

import java.security.SecureRandom;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.MemberMapper;

@Service
public class MemberService {

    private final MemberMapper memberMapper;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public MemberService(MemberMapper memberMapper) {
        this.memberMapper = memberMapper;
    }

    /** 회원가입: 성공하면 null, 실패하면 이유 문장 */
    public String join(MemberDTO m) {
        // 1) 아이디: 영문 소문자로 시작, 영문 소문자·숫자 4~20자
        if (isBlank(m.getMemberId()) || !m.getMemberId().trim().matches("^[a-z][a-z0-9]{3,19}$")) {
            return "아이디는 영문 소문자로 시작하는 4~20자(영문·숫자)로 입력해 주세요.";
        }
        m.setMemberId(m.getMemberId().trim());
        if (memberMapper.countByMemberId(m.getMemberId()) > 0) return "이미 사용 중인 아이디예요.";

        // 2) 비밀번호 + 비밀번호 확인
        if (m.getPassword() == null || m.getPassword().length() < 8) return "비밀번호는 8자 이상이어야 해요.";
        if (!m.getPassword().equals(m.getPasswordConfirm())) return "비밀번호가 일치하지 않아요.";

        // 3) 이름
        if (isBlank(m.getNickname())) return "이름을 입력해 주세요.";
        m.setNickname(m.getNickname().trim());

        // 4) 이메일 (선택): 입력했을 때만 중복 검사
        if (isBlank(m.getEmail())) {
            m.setEmail(null);
        } else {
            m.setEmail(m.getEmail().trim().toLowerCase());
            if (memberMapper.countByEmail(m.getEmail()) > 0) return "이미 사용 중인 이메일이에요.";
        }

        // 5) 암호화 → passwordHash, 원문은 버림
        m.setPasswordHash(encoder.encode(m.getPassword()));
        m.setPassword(null);
        m.setPasswordConfirm(null);

        // 6) 나머지 값
        m.setFriendCode(newFriendCode());
        if (isBlank(m.getLang())) m.setLang("ko");
        if (isBlank(m.getRegionCode())) m.setRegionCode(null);
        m.setAlertYn("Y".equals(m.getAlertYn()) ? "Y" : "N");

        // 7) 저장
        memberMapper.insertMember(m);
        return null;
    }

    /** 로그인: 성공하면 회원 정보, 실패하면 null */
    public MemberDTO login(String memberId, String password) {
        if (isBlank(memberId) || isBlank(password)) return null;

        MemberDTO m = memberMapper.findByMemberId(memberId.trim());
        if (m == null) return null;                                   // 없는 아이디
        if (!encoder.matches(password, m.getPasswordHash())) return null; // 비밀번호 틀림

        m.setPasswordHash(null);   // 세션에 비밀번호 해시는 넣지 않음
        return m;
    }

    /** 겹치지 않는 8자리 친구코드 */
    private String newFriendCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(8);
            for (int i = 0; i < 8; i++) sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            code = sb.toString();
        } while (memberMapper.countByFriendCode(code) > 0);
        return code;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }
}