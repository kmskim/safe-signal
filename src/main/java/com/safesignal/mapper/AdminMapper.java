package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

// 관리자 페이지 숫자 카드용 (조회만 해요)
@Mapper
public interface AdminMapper {

    // 전체 회원 수 (관리자 계정은 빼고)
    @Select("SELECT COUNT(*) FROM member WHERE COALESCE(role, 'USER') <> 'ADMIN'")
    long countMembers();

    // 오늘 가입한 회원 수
    @Select("SELECT COUNT(*) FROM member WHERE COALESCE(role, 'USER') <> 'ADMIN' AND created_at::date = CURRENT_DATE")
    long countMembersToday();

    // 재난 알림 받기(Y) 회원 수
    @Select("SELECT COUNT(*) FROM member WHERE COALESCE(role, 'USER') <> 'ADMIN' AND alert_yn = 'Y'")
    long countAlertMembers();

    // 오늘 보낸 알림 중 실제 재난 (source 가 ADMIN 이 아닌 것)
    @Select("SELECT COUNT(*) FROM alert a JOIN disaster d ON d.disaster_id = a.disaster_id "
          + "WHERE a.created_at::date = CURRENT_DATE AND d.source <> 'ADMIN'")
    long countAlertsTodayReal();

    // 오늘 보낸 알림 중 시연 (source = ADMIN)
    @Select("SELECT COUNT(*) FROM alert a JOIN disaster d ON d.disaster_id = a.disaster_id "
          + "WHERE a.created_at::date = CURRENT_DATE AND d.source = 'ADMIN'")
    long countAlertsTodayDrill();
}