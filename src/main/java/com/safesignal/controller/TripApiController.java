package com.safesignal.controller;

import java.util.List;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.safesignal.CurrentMember;
import com.safesignal.domain.TripDto;
import com.safesignal.mapper.TripMapper;

@RestController
@RequestMapping("/api/me/trips")
@RequiredArgsConstructor
public class TripApiController {

    private final TripMapper mapper;
    private final CurrentMember currentMember;      // 로그인 회원(member_num) 확인. 로그인 안 했으면 401

    // GET: 내 여행지 목록
    @GetMapping
    public List<TripDto> list(HttpSession session) {
        return mapper.findByMember(currentMember.requireId(session));
    }

    // POST: 여행지 추가
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TripDto create(@RequestBody TripDto body, HttpSession session) {
        long memberId = currentMember.requireId(session);
        validate(body);
        try {
            mapper.insert(memberId, body);          // body.id에 새 spot_id가 채워짐
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 지역이에요");   // region_code가 region 테이블에 없음
        }
        return body;
    }

    // PUT: 여행지 수정
    @PutMapping("/{id}")
    public TripDto update(@PathVariable long id, @RequestBody TripDto body, HttpSession session) {
        long memberId = currentMember.requireId(session);
        validate(body);
        int n;
        try {
            n = mapper.update(memberId, id, body);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 지역이에요");
        }
        if (n == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);   // 없거나 내 여행지가 아님
        body.setId(id);
        return body;
    }

    // DELETE: 여행지 삭제 (내 것만)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, HttpSession session) {
        if (mapper.delete(currentMember.requireId(session), id) == 0)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    // 입력값 검사 (화면에서 한 번 검사하지만 서버에서도 반드시 검사)
    private void validate(TripDto t) {
        if (t.getSpotName() == null || t.getSpotName().isBlank() || t.getSpotName().length() > 100)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지역을 확인해 주세요");
        if (t.getRegionCode() == null || t.getRegionCode().length() != 2)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지역 코드를 확인해 주세요");
        if (t.getStartDate() == null || t.getEndDate() == null || t.getEndDate().isBefore(t.getStartDate()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "종료일이 시작일보다 빨라요");
        if (t.getMemo() != null) {
            String m = t.getMemo().trim();
            if (m.length() > 200) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "메모는 200자까지예요");
            t.setMemo(m.isEmpty() ? null : m);       // 빈 메모는 null로 저장
        }
        if ((t.getLat() != null && Math.abs(t.getLat()) > 90) || (t.getLng() != null && Math.abs(t.getLng()) > 180))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "좌표를 확인해 주세요");
    }
}