package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface AlertMapper {
    int insertAlertsForDisaster(@Param("disasterId") Long disasterId,
                                @Param("minSeverity") int minSeverity);
}