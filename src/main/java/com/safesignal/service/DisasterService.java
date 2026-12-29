package com.safesignal.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;
import com.safesignal.domain.Disaster;
import com.safesignal.domain.DisasterRegion;
import com.safesignal.domain.QuakeDto;
import com.safesignal.mapper.DisasterMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import com.safesignal.event.NewDisasterEvent;


@Service
@RequiredArgsConstructor
public class DisasterService {

    private static final DateTimeFormatter FMT =
        DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm:ss");

    private final DisasterMapper disasterMapper;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;
    
    
    /** 신규로 저장된 건수를 돌려줌 */
    @Transactional
    public int saveAll(List<QuakeDto> quakes) {
        int newCount = 0;
        for (QuakeDto dto : quakes) {
            // 진도 정보(DetailScale)만 저장
            if (dto.getIssue() == null || !"DetailScale".equals(dto.getIssue().getType())) continue;
            if (saveOne(dto)) newCount++;
        }
        return newCount;
    }

    private boolean saveOne(QuakeDto dto) {
        QuakeDto.Earthquake eq = dto.getEarthquake();
        QuakeDto.Hypocenter h = eq.getHypocenter();

        Disaster d = new Disaster();
        d.setSource("P2P");
        d.setExtEventId(dto.getId());
        d.setDisasterType("EARTHQUAKE");
        d.setTitle(h.getName() + " 지진");
        d.setEpicenterName(h.getName());
        d.setLatitude(h.getLatitude());
        d.setLongitude(h.getLongitude());
        d.setDepthKm(h.getDepth());
        d.setMagnitude(h.getMagnitude() < 0 ? null : h.getMagnitude()); // 음수 = 불명
        d.setRawLevel(String.valueOf(eq.getMaxScale()));
        d.setSeverity(toSeverity(eq.getMaxScale()));
        d.setTsunamiInfo(eq.getDomesticTsunami());
        d.setOccurredAt(LocalDateTime.parse(eq.getTime(), FMT));
        d.setReportedAt(LocalDateTime.parse(dto.getIssue().getTime(), FMT));
        d.setRawJson(toJson(dto));

        // 0이면 이미 저장된 재난 → 지역 저장도 건너뜀
        if (disasterMapper.insertDisaster(d) == 0) return false;

        // 도도부현별 최대 진도만 뽑아서 저장
        Map<String, Integer> prefMax = new LinkedHashMap<>();
        if (dto.getPoints() != null) {
            for (QuakeDto.Point p : dto.getPoints()) {
                prefMax.merge(p.getPref(), p.getScale(), Math::max);
            }
        }
        for (Map.Entry<String, Integer> e : prefMax.entrySet()) {
            DisasterRegion r = new DisasterRegion();
            r.setDisasterId(d.getDisasterId());
            r.setPrefNameJa(e.getKey());
            r.setRawLevel(String.valueOf(e.getValue()));
            r.setSeverity(toSeverity(e.getValue()));
            disasterMapper.insertDisasterRegion(r);
        }
        eventPublisher.publishEvent(new NewDisasterEvent(d.getDisasterId()));
        return true;
    }

    // 진도 코드 → 팀 위험도 (README 제안표 기준, 팀 기준이 있으면 여기만 바꾸면 됨)
    private int toSeverity(int scale) {
        if (scale <= 30) return 1;   // 진도 1~3: 정보
        if (scale <= 50) return 2;   // 진도 4~5강: 주의
        return 3;                    // 진도 6약 이상: 위험
    }

    private String toJson(QuakeDto dto) {
        return objectMapper.writeValueAsString(dto);
    }
}