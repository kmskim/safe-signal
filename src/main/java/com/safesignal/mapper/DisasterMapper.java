package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import com.safesignal.domain.Disaster;
import com.safesignal.domain.DisasterRegion;

@Mapper
public interface DisasterMapper {
    int insertDisaster(Disaster disaster);
    int insertDisasterRegion(DisasterRegion region);
}