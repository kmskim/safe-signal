package com.safesignal.domain;

import lombok.Getter;
import lombok.Setter;

@Getter @Setter
public class DrillStatus {
    private Long disasterId;
    private String title;
    private Integer sent;
}