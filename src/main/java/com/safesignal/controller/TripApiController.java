package com.safesignal.controller;

import java.util.List;
import java.util.Map;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import com.safesignal.domain.Disaster;
import com.safesignal.mapper.DisasterMapper;
import com.safesignal.CurrentMember;
import com.safesignal.domain.TripDto;
import com.safesignal.mapper.TripMapper;

@RestController
@RequestMapping("/api/me/trips")
@RequiredArgsConstructor
public class TripApiController {
    private final TripMapper mapper;
    private final CurrentMember currentMember;      // 로그인 회원(member_num) 확인. 로그인 안 했으면 401
    // 지역별 재난정보 조회
    private final DisasterMapper disasterMapper;
    // GET: 내 여행지 목록
    @GetMapping
    public List<TripDto> list(HttpSession session) {
        return mapper.findByMember(currentMember.requireId(session));
    }

    // POST: 여행지 추가
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TripDto create(
            @RequestBody TripDto body,
            HttpSession session
    ) {
        System.out.println("[TRIP] Controller 진입");
        long memberId = currentMember.requireId(session);
        System.out.println("[TRIP] 회원 인증 통과");
        System.out.println("[TRIP] spotName: " + body.getSpotName());
        System.out.println("[TRIP] regionCode: " + body.getRegionCode());
        System.out.println("[TRIP] startDate: " + body.getStartDate());
        System.out.println("[TRIP] endDate: " + body.getEndDate());
        // 1. 입력값 검사
        try {
            validate(body);
            System.out.println("[TRIP] 입력값 검사 통과");
        } catch (ResponseStatusException e) {
            System.err.println(
                    "[TRIP] 입력값 검사 실패: " + e.getReason()
            );
            throw e;
        }
        // 2. PostgreSQL 저장
        try {
            System.out.println("[TRIP] INSERT 실행 시작");
            mapper.insert(memberId, body);
            System.out.println("[TRIP] INSERT 성공");
        } catch (DataIntegrityViolationException e) {
            System.err.println(
                    "[TRIP] DB 저장 실패: "
                            + e.getMostSpecificCause().getMessage()
            );
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "여행지 저장 실패"
            );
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

    /**
     * 선택한 여행지의 지역별 재난정보 조회
     *
     * active : 현재 발효 중인 재난
     * recent : 최근 7일간 발표된 재난정보
     */
    @GetMapping("/regions/{regionCode}/disasters")
    public Map<String, List<Disaster>> getRegionDisasters(
            @PathVariable("regionCode") String regionCode
    ) {

        // 지역 코드 유효성 검사
        if (regionCode == null || regionCode.length() != 2) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "지역 코드를 확인해 주세요"
            );
        }
        // 상단 재난 위험도에 사용할 정보
        List<Disaster> active =
                disasterMapper.selectActiveByRegion(regionCode);
        // 하단 최근 재난정보에 사용할 정보
        List<Disaster> recent =
                disasterMapper.selectRecentByRegion(regionCode);
        // 두 데이터를 하나의 JSON 객체로 반환
        return Map.of(
                "active", active,
                "recent", recent
        );
    }
}