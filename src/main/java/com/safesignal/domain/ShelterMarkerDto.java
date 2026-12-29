package com.safesignal.domain;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter  @Setter  @NoArgsConstructor
public class ShelterMarkerDto {
    private Long id;
    private String name;
    private String type;        // INDOOR / OUTDOOR / TEMPORARY
    private double lat;
    private double lng;
    private int imageKey;
}