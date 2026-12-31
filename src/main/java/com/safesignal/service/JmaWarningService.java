package com.safesignal.service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import com.safesignal.domain.ActiveWarningRow;
import com.safesignal.domain.Disaster;
import com.safesignal.event.NewDisasterEvent;
import com.safesignal.mapper.DisasterMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class JmaWarningService {

    // 기상청 경보·주의보 (전국). 공식 API가 아니라 URL이 바뀔 수 있음 (2026-05-29 개편 후 r8 형식)
    private static final String URL = "https://www.jma.go.jp/bosai/warning/data/r8/map.json";
    private static final int MIN_REPORTS = 30;   // 이보다 적게 파싱되면 실패로 보고 아무것도 안 바꿈
    private static final ZoneId JST = ZoneId.of("Asia/Tokyo");
    private static final DateTimeFormatter KEY_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmm");

    record Rule(String type, int severity) {}
    public record Parsed(int reportCount, Map<String, String> active) {}

    private static Map.Entry<String, Rule> r(String code, String type, int sev) {
        return Map.entry(code, new Rule(type, sev));
    }

    // 경보 코드 → (재난 종류, 위험도). 주의보=1, 경보=2, 위험경보·특별경보=3
    private static final Map<String, Rule> RULES = Map.ofEntries(
        r("10", "HEAVY_RAIN", 1), r("03", "HEAVY_RAIN", 2), r("43", "HEAVY_RAIN", 3), r("33", "HEAVY_RAIN", 3),
        r("29", "LANDSLIDE", 1),  r("09", "LANDSLIDE", 2),  r("49", "LANDSLIDE", 3),  r("39", "LANDSLIDE", 3),
        r("19", "STORM_SURGE", 1), r("08", "STORM_SURGE", 2), r("48", "STORM_SURGE", 3), r("38", "STORM_SURGE", 3),
        r("15", "STORM", 1), r("05", "STORM", 2), r("35", "STORM", 3),
        r("13", "STORM", 1), r("02", "STORM", 2), r("32", "STORM", 3),
        r("12", "HEAVY_SNOW", 1), r("06", "HEAVY_SNOW", 2), r("36", "HEAVY_SNOW", 3),
        r("16", "WAVE", 1), r("07", "WAVE", 2), r("37", "WAVE", 3)
    );

    private final RestTemplate restTemplate = new RestTemplate();
    private final DisasterMapper disasterMapper;
    private final ApplicationEventPublisher eventPublisher;

    // ---------- JSON 읽기 도우미 (Jackson 버전과 상관없이 Map/List로 처리) ----------
    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object o) {
        return o instanceof Map ? (Map<String, Object>) o : Map.of();
    }

    @SuppressWarnings("unchecked")
    private static List<Object> list(Object o) {
        return o instanceof List ? (List<Object>) o : List.of();
    }

    private static String str(Object o) {
        return o == null ? null : String.valueOf(o);
    }

    private static LocalDateTime toJst(String iso) {
        return OffsetDateTime.parse(iso).atZoneSameInstant(JST).toLocalDateTime();
    }

    /** 기상청에서 받아서 "도도부현:경보코드 → 발표시각" 형태로 현재 발효 중인 것만 모음 */
    public Parsed fetchActive() {
        Object root = restTemplate.getForObject(URL, Object.class);
        int reportCount = 0;
        Map<String, String> active = new LinkedHashMap<>();

        for (Object rep : list(root)) {
            Map<String, Object> report = map(rep);
            String reportTime = str(report.get("reportDatetime"));
            List<Object> items = list(map(report.get("warning")).get("class20Items"));
            if (reportTime == null || items.isEmpty()) continue;
            reportCount++;

            for (Object it : items) {
                Map<String, Object> item = map(it);
                String areaCode = str(item.get("areaCode"));
                if (areaCode == null || areaCode.length() < 2) continue;
                String pref = areaCode.substring(0, 2);   // 시·구·정·촌 코드 앞 2자리 = 도도부현 코드

                for (Object k : list(item.get("kinds"))) {
                    Map<String, Object> kind = map(k);
                    String code = str(kind.get("code"));
                    String status = str(kind.get("status"));
                    if (code == null || !RULES.containsKey(code)) continue;
                    // 현재 발효 중인 것은 "発表"(발표)와 "継続"(계속)뿐. "解除"(해제)는 제외
                    if (!"発表".equals(status) && !"継続".equals(status)) continue;
                    active.merge(pref + ":" + code, reportTime, (a, b) -> a.compareTo(b) >= 0 ? a : b);
                }
            }
        }
        return new Parsed(reportCount, active);
    }

    /** 1분마다 호출: 새로 발효된 것은 저장+알림, 끝난 것은 종료 처리 */
    @Transactional
    public String sync() {
        Parsed p = fetchActive();
        if (p.reportCount() < MIN_REPORTS) {
            log.warn("[경보 동기화] 파싱된 보고서가 {}건뿐이라 건너뜀 (JSON 구조가 바뀌었는지 확인)", p.reportCount());
            return "건너뜀(파싱 " + p.reportCount() + "건)";
        }

        // DB에 이미 발효 중으로 저장된 기상청 경보
        Set<String> known = new HashSet<>();
        int ended = 0;
        for (ActiveWarningRow row : disasterMapper.selectActiveJmaDisasters()) {
            String key = row.getRegionCode() + ":" + row.getRawLevel();
            if (p.active().containsKey(key)) {
                known.add(key);                                   // 계속 발효 중
            } else {
                ended += disasterMapper.updateDisasterEnded(row.getDisasterId());   // 끝남 → 해제 처리
            }
        }

        int created = 0;
        String detectedAt = LocalDateTime.now(JST).format(KEY_TIME);
        for (Map.Entry<String, String> e : p.active().entrySet()) {
            if (known.contains(e.getKey())) continue;             // 이미 아는 경보는 신규가 아님

            String[] kp = e.getKey().split(":");
            String pref = kp[0];
            String code = kp[1];
            Rule rule = RULES.get(code);
            LocalDateTime reported = toJst(e.getValue());

            Disaster d = new Disaster();
            d.setSource("JMA");
            d.setExtEventId(pref + "-" + code + "-" + detectedAt);
            d.setDisasterType(rule.type());
            d.setTitle("[JMA] " + pref + " " + code);
            d.setRawLevel(code);
            d.setSeverity(rule.severity());
            d.setOccurredAt(reported);
            d.setReportedAt(reported);
            d.setRawJson("{\"src\":\"jma-warning\",\"pref\":\"" + pref + "\",\"code\":\"" + code + "\"}");

            if (disasterMapper.insertDisaster(d) == 0) continue;
            disasterMapper.insertDisasterRegionByCode(d.getDisasterId(), pref, code, rule.severity());
            eventPublisher.publishEvent(new NewDisasterEvent(d.getDisasterId()));
            created++;
        }
        String result = "신규 " + created + "건, 종료 " + ended + "건 (발효 중 " + p.active().size() + "개)";
        log.info("[경보 동기화] {}", result);
        return result;
    }
}