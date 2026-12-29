package com.safesignal.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter @Setter @NoArgsConstructor
public class ShelterDetailDto extends ShelterMarkerDto {
    private String addr;
    private String typeDetail;
    private Integer capacity;           // NULL 가능
    private Integer usagePct;           // NULL 가능
    private boolean open;
    @JsonIgnore
    private String facilitiesRaw;     // DB의 쉼표 문자열 (응답에는 안 내려감)
    private List<String> facilities = List.of();  // 서비스에서 채움
}