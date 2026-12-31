package com.safesignal.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.safesignal.domain.ActiveWarningRow;
import com.safesignal.domain.Disaster;
import com.safesignal.domain.DisasterRegion;

@Mapper
public interface DisasterMapper {
    int insertDisaster(Disaster disaster);
    int insertDisasterRegion(DisasterRegion region);

    int insertDisasterRegionByCode(@Param("disasterId") Long disasterId,
            @Param("regionCode") String regionCode,
            @Param("rawLevel") String rawLevel,
            @Param("severity") int severity);

    List<ActiveWarningRow> selectActiveJmaDisasters();

    int updateDisasterEnded(@Param("disasterId") Long disasterId);

    // 선택한 지역의 발효 중인 재난 조회
    List<Disaster> selectActiveByRegion(
            @Param("regionCode") String regionCode
    );

    // 선택한 지역의 최근 7일 재난정보 조회
    List<Disaster> selectRecentByRegion(
            @Param("regionCode") String regionCode
    );
}

