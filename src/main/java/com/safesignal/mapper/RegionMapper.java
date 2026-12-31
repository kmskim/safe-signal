package com.safesignal.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import com.safesignal.domain.RegionDTO;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface RegionMapper {
    List<RegionDTO> findAll();                 // 도도부현 47개 전체 (코드 순)
    RegionDTO findByCode(String regionCode);   // 코드로 한 개 조회
    int countByCode(String regionCode);        // 있는 코드인지 확인
    String findNameKo(@Param("regionCode") String code);          // region_code → name_ko (없으면 null)
}