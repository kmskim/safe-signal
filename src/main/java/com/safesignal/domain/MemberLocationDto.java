package com.safesignal.domain;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class MemberLocationDto {
    private Long member_Id;
    private double lat;
    private double lng;
    private LocalDateTime update_at;

}
