package com.safesignal.domain;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegionDTO {
    private String regionCode;  // region_code 도도부현 코드 01~47
    private String nameJa;      // name_ja 일본어명
    private String nameKo;      // name_ko 한국어명
    private String nameEn;      // name_en 영어명
    private String nameZh;      // name_zh 중국어명 (간체자)

    /** 회원 언어에 맞는 지역 이름 (없으면 한국어명) */
    public String nameFor(String lang) {
        if ("ja".equals(lang)) return nameJa;
        if ("en".equals(lang)) return nameEn;
        if ("zh".equals(lang)) return nameZh;
        return nameKo;
    }
}