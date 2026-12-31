package com.safesignal.util;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import com.safesignal.domain.AlertResponse;

public class AlertLocalizer {
    // 클래스 맨 위 필드들 사이에 추가
    private static final String[] HEAT = {"열사병", "中暑", "熱中症", "Heat stroke"};
	
    // 배열 순서는 항상 ko, zh, ja, en
    private static final Map<String, String[]> TYPE = Map.of(
        "EARTHQUAKE",  new String[]{"지진", "地震", "地震", "Earthquake"},
        "TSUNAMI",     new String[]{"쓰나미", "海啸", "津波", "Tsunami"},
        "TYPHOON",     new String[]{"태풍", "台风", "台風", "Typhoon"},
        "HEAVY_RAIN",  new String[]{"호우", "暴雨", "大雨", "Heavy rain"},
        "HEAVY_SNOW",  new String[]{"폭설", "暴雪", "大雪", "Heavy snow"},
        "LANDSLIDE",   new String[]{"토사재해", "泥石流/滑坡", "土砂災害", "Landslide"},
        "STORM_SURGE", new String[]{"고조(폭풍해일)", "风暴潮", "高潮", "Storm surge"},
        "STORM",       new String[]{"폭풍", "暴风", "暴風", "Storm"},
        "WAVE",        new String[]{"파랑", "海浪", "波浪", "High waves"},
        "ETC",         new String[]{"재난", "灾害", "災害", "Disaster"}
    );

    // 지진 진도 코드 → 표시 (API의 최대진도 코드)
    private static final Map<String, String[]> SCALE = Map.of(
        "10", new String[]{"1", "1", "1", "1"},
        "20", new String[]{"2", "2", "2", "2"},
        "30", new String[]{"3", "3", "3", "3"},
        "40", new String[]{"4", "4", "4", "4"},
        "45", new String[]{"5약", "5弱", "5弱", "5-"},
        "50", new String[]{"5강", "5强", "5強", "5+"},
        "55", new String[]{"6약", "6弱", "6弱", "6-"},
        "60", new String[]{"6강", "6强", "6強", "6+"},
        "70", new String[]{"7", "7", "7", "7"}
    );

    private static final String[] SCALE_WORD = {"진도", "震度", "震度", "Intensity"};
    private static final String[] MAG_WORD   = {"규모", "震级", "マグニチュード", "Magnitude"};
    private static final String[] EPI_WORD   = {"진원지", "震中", "震源", "Epicenter"};
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private static int idx(String lang) {
        if ("ko".equals(lang)) return 0;
        if ("zh".equals(lang)) return 1;
        if ("ja".equals(lang)) return 2;
        return 3;
    }

    /** 제목과 상세를 회원 언어로 만들어서 채움 */
    public static void apply(AlertResponse a) {
        int i = idx(a.getLang());

        String[] t = TYPE.get(a.getDisasterType());
        if ("HEAT".equals(a.getDisasterType())) t = HEAT;
        String typeName = (t != null ? t : TYPE.get("ETC"))[i];

        StringBuilder title = new StringBuilder();
        if (a.getRegionName() != null) title.append(a.getRegionName()).append(' ');
        title.append(typeName);

        // 진도 코드는 지진일 때만 해석 (경보 코드와 숫자가 겹치기 때문)
        if ("EARTHQUAKE".equals(a.getDisasterType()) && a.getLocalScale() != null) {
            String[] s = SCALE.get(a.getLocalScale());
            if (s != null) title.append(" · ").append(SCALE_WORD[i]).append(' ').append(s[i]);
        }

        if (!"EARTHQUAKE".equals(a.getDisasterType())
                && a.getSeverity() != null && a.getSeverity() >= 1 && a.getSeverity() <= 3) {
            title.append(' ').append(LEVEL[i][a.getSeverity() - 1]);
        }
        
        a.setTitle(title.toString());

        List<String> parts = new ArrayList<>();
        if (a.getOccurredAt() != null) parts.add(a.getOccurredAt().format(TIME) + " JST");
        if (a.getMagnitude() != null) parts.add(MAG_WORD[i] + " " + a.getMagnitude());
        if (a.getEpicenterName() != null && !a.getEpicenterName().isBlank()) {
            parts.add(EPI_WORD[i] + ": " + a.getEpicenterName());   // 진원지는 일본어 원문 그대로
        }
        a.setDetail(String.join(" · ", parts));
        // 관리자 시연 알림은 관리자가 쓴 문구를 그대로 보여줌
        if ("ADMIN".equals(a.getSource()) && a.getMessage() != null && !a.getMessage().isBlank()) {
            a.setDetail(a.getMessage());
        }
    }
    
    
    private static final String[][] LEVEL = {
            {"주의보", "경보", "위험·특별경보"},
            {"注意报", "警报", "危险/特别警报"},
            {"注意報", "警報", "危険・特別警報"},
            {"Advisory", "Warning", "Emergency Warning"}
        };    
    
    
    
    
    
    
    
    
    
}