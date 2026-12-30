package com.safesignal.service;

import com.safesignal.CurrentMember;
import com.safesignal.controller.MemberController;
import com.safesignal.domain.MemberDTO;
import com.safesignal.domain.PersonalPlanDTO;
import com.safesignal.domain.ShelterDetailDto;

import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class PersonalPlanService {

    private final CurrentMember currentMember;
    private final MemberService memberService;
    private final FavoriteService favoriteService;
    private final ShelterService shelterService;

    // 개인 맞춤 PDF에 필요한 데이터 생성
    public PersonalPlanDTO createPlan(
            HttpSession session,
            long shelterId,
            double startLat,
            double startLng) {

        // 로그인 회원 확인
        long memberId = currentMember.requireId(session);

        MemberDTO login = (MemberDTO) session.getAttribute(
            MemberController.LOGIN_MEMBER
        );

        MemberDTO member = memberService.getMember(
            login.getMemberId()
        );

        if (member == null) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "회원 정보를 찾을 수 없습니다."
            );
        }

        // 출발 위치 검증
        if (!isValidLocation(startLat, startLng)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "출발 위치를 확인해 주세요."
            );
        }

        // 본인이 찜한 대피소인지 확인
        boolean favorite = favoriteService.list(memberId)
            .stream()
            .anyMatch(s -> s.getId() != null
                && s.getId() == shelterId);

        if (!favorite) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "즐겨찾기한 대피소를 선택해 주세요."
            );
        }

        // 대피소 상세 정보 조회
        ShelterDetailDto shelter =
            shelterService.detail(shelterId);

        // 대피소 좌표 검증
        if (!isValidLocation(shelter.getLat(), shelter.getLng())
                || shelter.getLat() == 0
                || shelter.getLng() == 0) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "대피소 위치 정보가 올바르지 않습니다."
            );
        }

        // 회원 체류 지역 조회
        String regionName = memberService.getRegionName(
            member.getRegionCode(), "ko"
        );

        if (regionName == null || regionName.isBlank()) {
            regionName = "미설정";
        }

        // 대피소 주소 확인
        String address = shelter.getAddr();

        if (address == null || address.isBlank()) {
            address = "住所未登録";
        }

        // PDF 생성용 DTO 반환
        return new PersonalPlanDTO(
            regionName,
            "선택한 출발 위치",
            shelter.getName(),
            address,
            startLat,
            startLng,
            shelter.getLat(),
            shelter.getLng(),
            false
        );
    }

    // 유효한 위도 및 경도인지 확인
    private boolean isValidLocation(double lat, double lng) {
        return Double.isFinite(lat)
            && Double.isFinite(lng)
            && Math.abs(lat) <= 90
            && Math.abs(lng) <= 180;
    }
}