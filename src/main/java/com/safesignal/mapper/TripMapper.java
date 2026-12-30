package com.safesignal.mapper;

import com.safesignal.domain.TripDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TripMapper {
    List<TripDto> findByMember(@Param("memberId") long memberId);
    int insert(@Param("memberId") long memberId, @Param("t") TripDto t);                    // 새 spot_id가 t.id에 채워짐
    int update(@Param("memberId") long memberId, @Param("id") long id, @Param("t") TripDto t);
    int delete(@Param("memberId") long memberId, @Param("id") long id);
}