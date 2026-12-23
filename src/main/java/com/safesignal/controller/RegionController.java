package com.safesignal.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.domain.RegionDTO;
import com.safesignal.mapper.RegionMapper;

@RestController
@RequestMapping("/region")
public class RegionController {

    private final RegionMapper regionMapper;

    public RegionController(RegionMapper regionMapper) {
        this.regionMapper = regionMapper;
    }

    // 지역 선택 목록 (회원가입, 마이페이지에서 사용)
    @GetMapping("/list")
    public List<RegionDTO> list() {
        return regionMapper.findAll();
    }
}