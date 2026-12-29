package com.safesignal.mapper;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import com.safesignal.domain.ShelterDetailDto;   // 실제 DTO 패키지 경로로
import com.safesignal.domain.ShelterMarkerDto;

@Mapper
public interface ShelterMapper {

    List<ShelterMarkerDto> findInBounds(@Param("minLat") double minLat, @Param("maxLat") double maxLat,
                                        @Param("minLng") double minLng, @Param("maxLng") double maxLng,
                                        @Param("cLat") double cLat, @Param("cLng") double cLng,
                                        @Param("limit") int limit);

    List<ShelterMarkerDto> searchByName(@Param("pattern") String pattern,
                                        @Param("cLat") double cLat, @Param("cLng") double cLng,
                                        @Param("limit") int limit);

    List<ShelterMarkerDto> findByIds(@Param("ids") List<Long> ids);

    ShelterDetailDto findDetail(@Param("id") long id);

    boolean exists(@Param("id") long id);
}