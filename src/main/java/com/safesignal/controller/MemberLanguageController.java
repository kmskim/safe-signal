package com.safesignal.controller;

import java.util.Map;
import java.util.Set;

import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.MemberLanguageMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/member/language")
public class MemberLanguageController {
    private static final Set<String> LANGUAGES = Set.of("ko", "ja", "en", "zh");
    private final MemberLanguageMapper mapper;

    public MemberLanguageController(MemberLanguageMapper mapper) {
        this.mapper = mapper;
    }

    private MemberDTO loggedMember(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) return null;
        Object value = session.getAttribute(MemberController.LOGIN_MEMBER);
        return value instanceof MemberDTO member ? member : null;
    }

    @GetMapping
    public Map<String, Object> getLanguage(HttpServletRequest request) {
        MemberDTO member = loggedMember(request);
        if (member == null || member.getMemberNum() == null)
            return Map.of("loggedIn", false);
        String lang = mapper.findLanguage(member.getMemberNum());
        if (lang == null) return Map.of("loggedIn", false);
        lang = lang.trim();
        if (!LANGUAGES.contains(lang)) lang = "ko";
        return Map.of("loggedIn", true, "lang", lang);
    }

    public record LanguageChange(String lang) {}

    // The browser may send only a language code, never a member ID or other profile fields.
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public Map<String, Object> updateLanguage(@RequestBody LanguageChange change,
                                               HttpServletRequest request) {
        MemberDTO member = loggedMember(request);
        if (member == null || member.getMemberNum() == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (change == null || change.lang() == null || !LANGUAGES.contains(change.lang()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if (mapper.updateLanguage(member.getMemberNum(), change.lang()) != 1)
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        member.setLang(change.lang());
        return Map.of("ok", true, "lang", change.lang());
    }
}
