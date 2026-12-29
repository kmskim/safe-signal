package com.safesignal.mapper;

import com.safesignal.domain.ShelterMarkerDto;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface FavoriteMapper {
    int insert(@Param("memberId") long memberId, @Param("shelterId") long shelterId);
    int delete(@Param("memberId") long memberId, @Param("shelterId") long shelterId);
    List<ShelterMarkerDto> findByMember(@Param("memberId") long memberId);
}
