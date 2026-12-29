package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface AlertSettingMapper {
    String selectAlertYn(@Param("memberNum") Long memberNum);
    int updateAlertYn(@Param("memberNum") Long memberNum, @Param("alertYn") String alertYn);
}