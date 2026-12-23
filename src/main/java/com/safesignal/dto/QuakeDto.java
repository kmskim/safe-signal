package com.safesignal.dto;

import java.util.List;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Getter;
import lombok.Setter;

@Getter @Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class QuakeDto {
    private String id;
    private int code;
    private Earthquake earthquake;
    private Issue issue;
    private List<Point> points;

    @Getter @Setter
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Earthquake {
        private String time;
        private int maxScale;
        private String domesticTsunami;
        private Hypocenter hypocenter;
    }

    @Getter @Setter
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Hypocenter {
        private String name;
        private double latitude;
        private double longitude;
        private int depth;
        private double magnitude;
    }

    @Getter @Setter
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Issue {
        private String time;
        private String type;
    }

    @Getter @Setter
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Point {
        private String pref;
        private String addr;
        private int scale;
    }
    
}