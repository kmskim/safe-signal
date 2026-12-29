package com.safesignal.controller;
import java.util.List;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

// ↓ 아래 두 import는 실제 DTO·Service 패키지 경로로 바꾸세요 (IntelliJ에서 Alt+Enter로 자동 import)
import com.safesignal.domain.ShelterDetailDto;
import com.safesignal.domain.ShelterMarkerDto;
import com.safesignal.service.ShelterService;

@RestController
@RequestMapping("/api/shelters")
@RequiredArgsConstructor
public class ShelterApiController {

    private final ShelterService service;

    @GetMapping
    public List<ShelterMarkerDto> inBounds(@RequestParam double minLat, @RequestParam double minLng,
                                           @RequestParam double maxLat, @RequestParam double maxLng) {
        return service.inBounds(minLat, minLng, maxLat, maxLng);
    }

    @GetMapping("/search")
    public List<ShelterMarkerDto> search(@RequestParam String q,
                                         @RequestParam double lat, @RequestParam double lng) {
        return service.search(q, lat, lng);
    }

    @GetMapping("/by-ids")
    public List<ShelterMarkerDto> byIds(@RequestParam List<Long> ids) {
        return service.byIds(ids);
    }

    @GetMapping("/{id}")
    public ShelterDetailDto detail(@PathVariable long id) {
        return service.detail(id);
    }
}