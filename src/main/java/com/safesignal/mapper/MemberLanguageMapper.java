package com.safesignal.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface MemberLanguageMapper {
    @Select("SELECT COALESCE(lang, 'ko') FROM member WHERE member_num = #{memberNum}")
    String findLanguage(@Param("memberNum") long memberNum);

    @Update("UPDATE member SET lang = #{lang}, updated_at = CURRENT_TIMESTAMP WHERE member_num = #{memberNum}")
    int updateLanguage(@Param("memberNum") long memberNum, @Param("lang") String lang);
}
