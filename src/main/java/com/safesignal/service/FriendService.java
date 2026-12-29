package com.safesignal.service;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.FriendMapper;

@Service
public class FriendService {

    private static final DateTimeFormatter DATE      = DateTimeFormatter.ofPattern("yyyy.MM.dd");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("MM.dd HH:mm");

    /** 저장할 수 있는 안전 상태: SAFE(안전해요), HELP(도와주세요) */
    private static final Set<String> SAFETY = Set.of("SAFE", "HELP");

    /** member_location 기본값(시부야역): 이 좌표면 실제 위치가 아님 */
    private static final double DEFAULT_LAT = 35.658514;
    private static final double DEFAULT_LNG = 139.70133;

    private final FriendMapper friendMapper;

    public FriendService(FriendMapper friendMapper) {
        this.friendMapper = friendMapper;
    }

    /** 친구코드로 회원 찾기 (띄어쓰기·하이픈 무시, 대문자로) */
    public MemberDTO findByCode(String code) {
        String c = normalize(code);
        if (c == null) return null;
        return friendMapper.findMemberByCode(c);
    }

    /** a가 b를 친구로 갖고 있는지 */
    public boolean isFriend(Long a, Long b) {
        return friendMapper.countFriend(a, b) > 0;
    }

    /**
     * 서로 친구 추가: 성공하면 null, 실패하면 이유 문장
     * 나 → 친구, 친구 → 나 두 줄을 한 번에 저장 (둘 중 하나만 저장되는 일 없게 트랜잭션)
     */
    @Transactional
    public String addMutual(Long myNum, String code) {
        MemberDTO target = findByCode(code);
        if (target == null) return "없는 친구코드예요. 코드를 다시 확인해 주세요.";
        if (target.getMemberNum().equals(myNum)) return "내 친구코드예요. 친구의 QR을 찍어 주세요.";
        if (isFriend(myNum, target.getMemberNum()) && isFriend(target.getMemberNum(), myNum)) {
            return "이미 친구예요.";
        }

        friendMapper.insertFriend(myNum, target.getMemberNum());   // 나 → 친구
        friendMapper.insertFriend(target.getMemberNum(), myNum);   // 친구 → 나
        return null;
    }

    /**
     * 친구 삭제: 성공하면 null, 실패하면 이유 문장
     * 나 → 친구, 친구 → 나 두 줄을 같이 지움 (내 목록에서도, 친구 목록에서도 사라짐)
     */
    @Transactional
    public String removeFriend(Long myNum, Long friendNum) {
        if (friendNum == null) return "삭제할 친구를 다시 선택해 주세요.";
        if (friendNum.equals(myNum)) return "나 자신은 삭제할 수 없어요.";
        if (!isFriend(myNum, friendNum) && !isFriend(friendNum, myNum)) {
            return "이미 친구 목록에 없어요.";
        }
        friendMapper.deleteFriend(myNum, friendNum);
        return null;
    }

    /**
     * 내 친구 목록
     * 날짜는 화면에 바로 쓸 수 있게 글자로 바꿔서 돌려줌
     *   friendSince       → 2026.12.26
     *   safetyUpdatedAt   → 12.26 13:19
     *   locationUpdatedAt → 12.29 22:09
     * 안전 상태가 비어 있으면 "UNKNOWN"(아직 확인 안 함)
     * 위치 상태(locationState)
     *   OK      → 위치 공유 켬 + 실제 위치 있음 (lat, lng 보냄)
     *   NONE    → 위치 공유는 켰지만 저장된 실제 위치가 없음 (기본값 시부야역이거나 줄이 없음)
     *   PRIVATE → 위치 공유를 끔
     */
    public List<Map<String, Object>> getFriends(Long myNum) {
        List<Map<String, Object>> list = friendMapper.findFriends(myNum);
        for (Map<String, Object> f : list) {
            f.put("friendSince", fmt(f.get("friendSince"), DATE));
            f.put("safetyUpdatedAt", fmt(f.get("safetyUpdatedAt"), DATE_TIME));
            if (f.get("safetyStatus") == null) {
                f.put("safetyStatus", "UNKNOWN");
            }
            cleanLocation(f);
        }
        return list;
    }

    /**
     * 내 안전 상태 바꾸기: 성공하면 null, 실패하면 이유 문장
     * SAFE, HELP 말고 다른 값은 저장하지 않음
     */
    public String setSafety(Long myNum, String status) {
        String s = status == null ? "" : status.trim().toUpperCase();
        if (!SAFETY.contains(s)) return "안전 상태를 다시 선택해 주세요.";
        friendMapper.updateSafety(myNum, s);
        return null;
    }

    /**
     * 내 안전 상태 읽기
     *   safetyStatus    → SAFE / HELP / UNKNOWN(아직 안 누름)
     *   safetyUpdatedAt → 12.26 13:19 (없으면 null)
     */
    public Map<String, Object> getMySafety(Long myNum) {
        Map<String, Object> row = friendMapper.findMySafety(myNum);
        Map<String, Object> result = new HashMap<>();
        Object status = row == null ? null : row.get("safetyStatus");
        result.put("safetyStatus", status == null ? "UNKNOWN" : status);
        result.put("safetyUpdatedAt", row == null ? null : fmt(row.get("safetyUpdatedAt"), DATE_TIME));
        return result;
    }

    /**
     * 친구 한 명의 위치 정리
     * - 공유를 껐으면 PRIVATE
     * - 좌표가 없거나 기본값(시부야역)이면 NONE (잘못된 위치를 보여 주지 않게 좌표를 지움)
     * - 실제 위치면 OK (좌표는 숫자로, 시각은 12.29 22:09 형식으로)
     */
    private void cleanLocation(Map<String, Object> f) {
        boolean shared = "Y".equals(f.get("locationShareYn"));
        Double lat = toDouble(f.get("lat"));
        Double lng = toDouble(f.get("lng"));

        if (!shared) {
            f.put("locationState", "PRIVATE");
            f.put("lat", null); f.put("lng", null); f.put("locationUpdatedAt", null);
            return;
        }
        boolean isDefault = lat != null && lng != null
                && Math.abs(lat - DEFAULT_LAT) < 0.000001 && Math.abs(lng - DEFAULT_LNG) < 0.000001;
        if (lat == null || lng == null || isDefault) {
            f.put("locationState", "NONE");
            f.put("lat", null); f.put("lng", null); f.put("locationUpdatedAt", null);
            return;
        }
        f.put("locationState", "OK");
        f.put("lat", lat);
        f.put("lng", lng);
        f.put("locationUpdatedAt", fmt(f.get("locationUpdatedAt"), DATE_TIME));
    }

    /** DB 숫자 값(BigDecimal 등)을 Double로 (없으면 null) */
    private Double toDouble(Object v) {
        if (v == null) return null;
        if (v instanceof Number n) return n.doubleValue();
        try { return Double.valueOf(v.toString()); } catch (NumberFormatException e) { return null; }
    }

    /** DB 날짜 값을 한국 시각 글자로 (값이 없으면 null) */
    private String fmt(Object value, DateTimeFormatter pattern) {
        if (value == null) return null;
        if (value instanceof Timestamp t) return t.toLocalDateTime().format(pattern);
        if (value instanceof LocalDateTime d) return d.format(pattern);
        if (value instanceof OffsetDateTime o) return o.atZoneSameInstant(ZoneId.of("Asia/Seoul")).toLocalDateTime().format(pattern);
        return value.toString();
    }

    /** 코드 정리: 띄어쓰기·하이픈 제거, 대문자, 8자리가 아니면 null */
    private String normalize(String code) {
        if (code == null) return null;
        String c = code.replaceAll("[\\s-]", "").toUpperCase();
        return c.length() == 8 ? c : null;
    }
}