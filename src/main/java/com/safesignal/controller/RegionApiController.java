package com.safesignal.controller;

import java.util.List;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.RegionDTO;
import com.safesignal.mapper.RegionMapper;

@RestController
@RequestMapping("/api/regions")
@RequiredArgsConstructor
public class RegionApiController {
    private final RegionMapper mapper;

    // GET /api/regions : 지역 목록 [{code, nameKo}]
    @GetMapping
    public List<RegionDTO> list() {
        return mapper.findAll();
    }
}