package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.safesignal.domain.AlertResponse;

@Mapper
public interface AlertMapper {
    int insertAlertsForDisaster(@Param("disasterId") Long disasterId,
                                @Param("minSeverity") int minSeverity);
    //알림
    List<AlertResponse> selectAlerts(@Param("memberNum") Long memberNum,
            @Param("afterId") Long afterId,
            @Param("limit") int limit);

	int countUnread(@Param("memberNum") Long memberNum);
	
	int markRead(@Param("alertId") Long alertId, @Param("memberNum") Long memberNum);
	
	int markAllRead(@Param("memberNum") Long memberNum);
	    
    
    
}