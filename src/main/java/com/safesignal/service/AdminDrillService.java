package com.safesignal.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.safesignal.domain.Disaster;
import com.safesignal.domain.DrillRequest;
import com.safesignal.domain.DrillStatus;
import com.safesignal.domain.RegionOption;
import com.safesignal.mapper.AdminDrillMapper;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminDrillService {

    private static final ZoneId JST = ZoneId.of("Asia/Tokyo");
    private static final DateTimeFormatter ID_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS");

    private record Def(String dbType, String label, String[] levelLabels, String[] rawLevels, int[] severities) {}
    public record StartResult(Long disasterId, String title, int sent) {}

    private static final String[] WARN_LV = {"주의보", "경보", "위험·특별경보"};
    private static final int[] SEV3 = {1, 2, 3};

    // 화면의 종류 id → DB 값. 진도는 지진 코드, 나머지는 기상청 경보 코드
    private static final Map<String, Def> TYPES = Map.of(
        "quake", new Def("EARTHQUAKE", "지진",
            new String[]{"진도 4", "진도 5약", "진도 5강", "진도 6약", "진도 6강", "진도 7"},
            new String[]{"40", "45", "50", "55", "60", "70"}, new int[]{2, 2, 2, 3, 3, 3}),
        "rain", new Def("HEAVY_RAIN", "호우", WARN_LV, new String[]{"10", "03", "43"}, SEV3),
        "snow", new Def("HEAVY_SNOW", "폭설", WARN_LV, new String[]{"12", "06", "36"}, SEV3),
        "heat", new Def("HEAT", "열사병", new String[]{"주의", "경계", "특별경계"}, new String[]{"1", "2", "3"}, SEV3)
    );

    private final AdminDrillMapper adminDrillMapper;

    public List<RegionOption> regions() {
        return adminDrillMapper.selectRegions();
    }

    public DrillStatus status() {
        return adminDrillMapper.selectActiveDrill();
    }

    @Transactional
    public StartResult start(DrillRequest req) {
        Def def = TYPES.get(req.type());
        String message = req.message() == null ? "" : req.message().trim();
        if (def == null || req.regionCode() == null || req.level() < 0 || req.level() >= def.rawLevels().length
                || message.isEmpty() || message.length() > 300) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "잘못된 요청입니다");
        }
        String regionName = adminDrillMapper.selectRegionName(req.regionCode());
        if (regionName == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "없는 지역입니다");
        }
        if (adminDrillMapper.selectActiveDrill() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 진행 중인 시연이 있습니다");
        }

        LocalDateTime now = LocalDateTime.now(JST);
        String title = regionName + " · " + def.label() + " " + def.levelLabels()[req.level()];
        int severity = def.severities()[req.level()];
        String rawLevel = def.rawLevels()[req.level()];

        Disaster d = new Disaster();
        d.setExtEventId("drill-" + now.format(ID_FMT));
        d.setDisasterType(def.dbType());
        d.setTitle(title);
        d.setRawLevel(rawLevel);
        d.setSeverity(severity);
        d.setOccurredAt(now);
        d.setReportedAt(now);
        d.setMessage(message);
        adminDrillMapper.insertDrillDisaster(d);

        adminDrillMapper.insertDrillRegion(d.getDisasterId(), req.regionCode(), rawLevel, severity);
        int sent = adminDrillMapper.insertDrillAlerts(d.getDisasterId(), req.regionCode(), req.sendAll());
        return new StartResult(d.getDisasterId(), title, sent);
    }

    @Transactional
    public boolean end() {
        DrillStatus s = adminDrillMapper.selectActiveDrill();
        if (s == null) return false;
        adminDrillMapper.endDrill(s.getDisasterId());
        adminDrillMapper.markDrillAlertsRead(s.getDisasterId());
        return true;
    }
}