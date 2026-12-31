package com.safesignal.domain;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class Disaster {
    private Long disasterId;
    private String source;
    private String extEventId;
    private String disasterType;
    private String title;
    private String epicenterName;
    private Double latitude;
    private Double longitude;
    private Integer depthKm;
    private Double magnitude;
    private String rawLevel;
    private Integer severity;
    private String tsunamiInfo;
    private LocalDateTime occurredAt;
    private LocalDateTime reportedAt;
    private String rawJson;
    private String message;
}