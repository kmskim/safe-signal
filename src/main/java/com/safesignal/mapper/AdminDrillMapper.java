package com.safesignal.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import com.safesignal.domain.Disaster;
import com.safesignal.domain.DrillStatus;
import com.safesignal.domain.RegionOption;

@Mapper
public interface AdminDrillMapper {
    List<RegionOption> selectRegions();
    String selectRegionName(@Param("regionCode") String regionCode);
    DrillStatus selectActiveDrill();
    int insertDrillDisaster(Disaster disaster);
    int insertDrillRegion(@Param("disasterId") Long disasterId, @Param("regionCode") String regionCode,
                          @Param("rawLevel") String rawLevel, @Param("severity") int severity);
    int insertDrillAlerts(@Param("disasterId") Long disasterId, @Param("regionCode") String regionCode,
                          @Param("sendAll") boolean sendAll);
    int endDrill(@Param("disasterId") Long disasterId);
    int markDrillAlertsRead(@Param("disasterId") Long disasterId);
}