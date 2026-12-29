package com.safesignal.service;

import com.safesignal.domain.ShelterDetailDto;
import com.safesignal.domain.ShelterMarkerDto;
import com.safesignal.mapper.ShelterMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShelterService {
    public static final int MARKER_LIMIT = 500;
    private static final int SEARCH_LIMIT = 30;

    private final ShelterMapper mapper;

    public List<ShelterMarkerDto> inBounds(double minLat, double minLng, double maxLat, double maxLng) {
        if (maxLat - minLat > 0.3 || maxLng - minLng > 0.3)      // 너무 넓은 범위는 DB 보호를 위해 거절
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지도 범위가 너무 넓어요");
        double cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;
        return mapper.findInBounds(minLat, maxLat, minLng, maxLng, cLat, cLng, MARKER_LIMIT);
    }

    public List<ShelterMarkerDto> search(String q, double lat, double lng) {
        String t = q == null ? "" : q.trim();
        if (t.isEmpty() || t.length() > 50)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "검색어를 확인해 주세요");
        String esc = t.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return mapper.searchByName("%" + esc + "%", lat, lng, SEARCH_LIMIT);
    }

    public List<ShelterMarkerDto> byIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return List.of();
        if (ids.size() > 100) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return mapper.findByIds(ids);
    }

    public ShelterDetailDto detail(long id) {
        ShelterDetailDto d = mapper.findDetail(id);
        if (d == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        String raw = d.getFacilitiesRaw();
        d.setFacilities(raw == null ? List.of()
                : Arrays.stream(raw.split(",")).map(String::trim).filter(x -> !x.isEmpty()).toList());
        return d;
    }
}