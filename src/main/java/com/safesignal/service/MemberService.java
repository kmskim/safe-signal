package com.safesignal.service;

import java.security.SecureRandom;
import java.util.Set;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.safesignal.domain.MemberDTO;
import com.safesignal.domain.MemberLocationDto;
import com.safesignal.domain.RegionDTO;
import com.safesignal.mapper.MemberLocationMapper;
import com.safesignal.mapper.MemberMapper;
import com.safesignal.mapper.RegionMapper;

@Service
public class MemberService {

    private final MemberMapper memberMapper;
    private final RegionMapper regionMapper;
    private final MemberLocationMapper memberLocationMapper;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final Set<String> LANGS = Set.of("ko", "en", "ja", "zh");

    public MemberService(MemberMapper memberMapper, RegionMapper regionMapper,
                         MemberLocationMapper memberLocationMapper) {
        this.memberMapper = memberMapper;
        this.regionMapper = regionMapper;
        this.memberLocationMapper = memberLocationMapper;
    }

    /** 회원가입 (위치 없이): 기본 위치(시부야역)로 저장 */
    public String join(MemberDTO m) {
        return join(m, null, null);
    }

    /**
     * 회원가입: 성공하면 null, 실패하면 이유 문장
     * - member 저장 후, 같은 회원 번호로 member_location도 한 줄 저장
     * - 재난 알림을 켜고 위치를 허용했으면 실제 위도·경도,
     *   아니면 회원 번호만 → 위도·경도는 DB 기본값(시부야역)
     * - 둘 중 하나라도 실패하면 둘 다 취소 (@Transactional)
     */
    @Transactional
    public String join(MemberDTO m, Double latitude, Double longitude) {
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

        // 5) 지역 (선택): region 테이블에 있는 코드만
        String regionError = checkRegion(m);
        if (regionError != null) return regionError;

        // 6) 암호화 → passwordHash, 원문은 버림
        m.setPasswordHash(encoder.encode(m.getPassword()));
        m.setPassword(null);
        m.setPasswordConfirm(null);

        // 7) 나머지 값
        m.setFriendCode(newFriendCode());
        if (isBlank(m.getLang()) || !LANGS.contains(m.getLang())) m.setLang("ko");
        m.setAlertYn("Y".equals(m.getAlertYn()) ? "Y" : "N");

        // 8) 위치: 재난 알림을 켰고, 값이 올바른 범위일 때만 사용 (아니면 기본 위치)
        boolean useLocation = "Y".equals(m.getAlertYn()) && isValidLocation(latitude, longitude);
        Double lat = useLocation ? latitude : null;
        Double lng = useLocation ? longitude : null;

        // 9) 저장: member → (새 회원 번호) → member_location
        memberMapper.insertMember(m);                                   // 저장 후 m.getMemberNum()에 새 번호가 들어옴
        memberLocationMapper.insertLocation(m.getMemberNum(), lat, lng);
        return null;
    }

    /** 로그인: 성공하면 회원 정보, 실패하면 null */
    public MemberDTO login(String memberId, String password) {
        if (isBlank(memberId) || isBlank(password)) return null;

        MemberDTO m = memberMapper.findByMemberId(memberId.trim());
        if (m == null) return null;                                       // 없는 아이디
        if (!encoder.matches(password, m.getPasswordHash())) return null; // 비밀번호 틀림

        m.setPasswordHash(null);   // 세션에 비밀번호 해시는 넣지 않음
        return m;
    }

    /** 마이페이지: 아이디로 최신 회원 정보 조회 (비밀번호 해시는 빼고) */
    public MemberDTO getMember(String memberId) {
        if (isBlank(memberId)) return null;
        MemberDTO m = memberMapper.findByMemberId(memberId);
        if (m != null) m.setPasswordHash(null);
        return m;
    }

    /** 마이페이지: 입력한 비밀번호가 현재 비밀번호와 맞는지 (실시간 확인용) */
    public boolean checkPassword(String memberId, String password) {
        if (isBlank(memberId) || isBlank(password)) return false;
        MemberDTO me = memberMapper.findByMemberId(memberId);
        return me != null && encoder.matches(password, me.getPasswordHash());
    }

    /** 지역 코드 → 회원 언어에 맞는 지역 이름 (없으면 null) */
    public String getRegionName(String regionCode, String lang) {
        if (isBlank(regionCode)) return null;
        RegionDTO r = regionMapper.findByCode(regionCode.trim());
        return r == null ? null : r.nameFor(lang);
    }

    /**
     * 내 정보 수정: 성공하면 null, 실패하면 이유 문장
     * - 이름, 이메일, 언어, 지역은 항상 저장
     * - 새 비밀번호를 입력했을 때만 현재 비밀번호 확인 후 비밀번호 변경
     */
    @Transactional
    public String updateProfile(String memberId, MemberDTO f, String currentPassword) {
        MemberDTO me = memberMapper.findByMemberId(memberId);
        if (me == null) return "회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.";

        // 1) 이름
        if (isBlank(f.getNickname())) return "이름을 입력해 주세요.";
        f.setNickname(f.getNickname().trim());
        if (f.getNickname().length() > 50) return "이름은 50자 이내로 입력해 주세요.";

        // 2) 이메일 (선택): 나를 뺀 다른 회원이 쓰고 있으면 안 됨
        if (isBlank(f.getEmail())) {
            f.setEmail(null);
        } else {
            f.setEmail(f.getEmail().trim().toLowerCase());
            if (!f.getEmail().matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) return "이메일 형식이 올바르지 않아요.";
            if (memberMapper.countByEmailExcept(f.getEmail(), me.getMemberNum()) > 0) return "이미 사용 중인 이메일이에요.";
        }

        // 3) 언어
        if (isBlank(f.getLang()) || !LANGS.contains(f.getLang())) f.setLang("ko");

        // 4) 지역 (선택)
        String regionError = checkRegion(f);
        if (regionError != null) return regionError;

        // 5) 비밀번호 (새 비밀번호를 입력했을 때만)
        boolean changePw = !isBlank(f.getPassword());
        if (changePw) {
            if (isBlank(currentPassword) || !encoder.matches(currentPassword, me.getPasswordHash())) {
                return "현재 비밀번호가 맞지 않아요.";
            }
            if (f.getPassword().length() < 8) return "새 비밀번호는 8자 이상이어야 해요.";
            if (f.getPassword().equals(currentPassword)) return "새 비밀번호가 현재 비밀번호와 같아요. 다른 비밀번호를 입력해 주세요.";
            if (!f.getPassword().equals(f.getPasswordConfirm())) return "새 비밀번호가 일치하지 않아요.";
        }

        // 6) 저장
        f.setMemberNum(me.getMemberNum());
        memberMapper.updateProfile(f);

        if (changePw) {
            f.setPasswordHash(encoder.encode(f.getPassword()));
            memberMapper.updatePassword(f);
        }
        f.setPassword(null);
        f.setPasswordConfirm(null);
        return null;
    }

    /** 친구에게 위치 공유 Y/N 저장: 성공하면 null, 실패하면 이유 문장 */
    @Transactional
    public String updateLocationShare(String memberId, String yn) {
        if (!"Y".equals(yn) && !"N".equals(yn)) return "잘못된 요청이에요.";
        MemberDTO me = memberMapper.findByMemberId(memberId);
        if (me == null) return "회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.";

        me.setLocationShareYn(yn);
        memberMapper.updateLocationShare(me);
        return null;
    }

    /** 재난 알림 수신 Y/N 저장: 성공하면 null, 실패하면 이유 문장 */
    @Transactional
    public String updateAlert(String memberId, String yn) {
        if (!"Y".equals(yn) && !"N".equals(yn)) return "잘못된 요청이에요.";
        MemberDTO me = memberMapper.findByMemberId(memberId);
        if (me == null) return "회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.";

        me.setAlertYn(yn);
        memberMapper.updateAlert(me);
        return null;
    }

    /**
     * 마이페이지: 내 위치 갱신 (현재 위치로 업데이트 버튼)
     * - member_location에 내 줄이 있으면 갱신(updateLocation)
     * - 없으면(예전 회원) 새로 추가(insertLocation)
     * 성공하면 null, 실패하면 이유 문장
     */
    @Transactional
    public String updateMyLocation(String memberId, Double lat, Double lng) {
        if (!isValidLocation(lat, lng)) return "위치 정보가 올바르지 않아요. 다시 시도해 주세요.";
        MemberDTO me = memberMapper.findByMemberId(memberId);
        if (me == null) return "회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.";

        int updated = memberLocationMapper.updateLocation(me.getMemberNum(), lat, lng);
        if (updated == 0) {
            memberLocationMapper.insertLocation(me.getMemberNum(), lat, lng);
        }
        return null;
    }

    /** 마이페이지: 내 저장된 위치 (없으면 null) */
    public MemberLocationDto getMyLocation(Long memberNum) {
        if (memberNum == null) return null;
        return memberLocationMapper.findLocation(memberNum);
    }
    
    /**
     * 회원탈퇴 : 성공하면 null, 실패하면 이유 문장
     * - 지금 비밀번호가 맞을 때만 탈퇴(실수 방지)
     * - member 한 줄만 지우면 CASCADE로 friend(양쪽), member_location, travel_spot,
     * favorite_shelter, alert의 내 줄도 DB가 같이 지워짐
     */
   @Transactional
   public String withdraw(String memberId, String password) {
	   if(isBlank(password)) return "비밀번호를 입력해 주세요.";
	   MemberDTO me = memberMapper.findByMemberId(memberId);
	   if(me == null) return "회원 정보를 찾을 수 없어요. 다시 로그인해 주세요.";
	   if(!encoder.matches(password, me.getPasswordHash())) return "비밀번호가 맞지 않아요.";
	   
	   int deleted = memberMapper.deleteMember(me.getMemberNum());
	   if(deleted == 0) return "탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.";
	   return null;
   }
   

    /** 위도·경도가 둘 다 있고 올바른 범위인지 (위도 -90~90, 경도 -180~180) */
    private boolean isValidLocation(Double lat, Double lng) {
        if (lat == null || lng == null) return false;
        if (lat.isNaN() || lng.isNaN()) return false;
        return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    }

    /** 지역 코드 확인: 비어 있으면 null로, 없는 코드면 오류 문장 */
    private String checkRegion(MemberDTO m) {
        if (isBlank(m.getRegionCode())) {
            m.setRegionCode(null);
            return null;
        }
        m.setRegionCode(m.getRegionCode().trim());
        if (regionMapper.countByCode(m.getRegionCode()) == 0) return "여행 지역을 다시 선택해 주세요.";
        return null;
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