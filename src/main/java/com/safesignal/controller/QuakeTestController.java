package com.safesignal.controller;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.QuakeDto;
import com.safesignal.service.DisasterService;
import com.safesignal.service.QuakeApiService;

@RestController
public class QuakeTestController {

    private final QuakeApiService quakeApiService;
    private final DisasterService disasterService;

    @GetMapping("/test/quakes")
    public List<QuakeDto> test() {
        return quakeApiService.fetchQuakes();
    }
    
    public QuakeTestController(QuakeApiService quakeApiService, DisasterService disasterService) {
        this.quakeApiService = quakeApiService;
        this.disasterService = disasterService;
    }

    @GetMapping("/test/save")
    public String save() {
        List<QuakeDto> list = quakeApiService.fetchQuakes();
        int newCount = disasterService.saveAll(list);
        return "받아온 " + list.size() + "건 중 신규 저장 " + newCount + "건";
    }
}