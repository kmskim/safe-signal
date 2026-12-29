package com.safesignal.controller;

import java.util.List;

import com.safesignal.CurrentMember;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.safesignal.CurrentMember;
import com.safesignal.dto.ShelterMarkerDto;
import com.safesignal.service.FavoriteService;

@RestController
@RequestMapping("/api/me/favorites")
@RequiredArgsConstructor
public class FavoriteApiController {
    private final FavoriteService service;
    private final CurrentMember currentMember;           // 로그인 회원 확인

    // GET: 내가 찜한 대피소 목록 (favorite_shelter)
    @GetMapping
    public List<ShelterMarkerDto> list(HttpSession session) {
        return service.list(currentMember.requireId(session));
    }

    // PUT: 찜 추가 (이미 찜했으면 그대로 두는 멱등 동작)
    @PutMapping("/{shelterId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(@PathVariable long shelterId, HttpSession session) {
        service.add(currentMember.requireId(session), shelterId);
    }

    // DELETE: 찜 해제
    @DeleteMapping("/{shelterId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable long shelterId, HttpSession session) {
        service.remove(currentMember.requireId(session), shelterId);
    }
}