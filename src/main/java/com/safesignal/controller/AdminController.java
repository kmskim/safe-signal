package com.safesignal.controller;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.AdminMapper;

import jakarta.servlet.http.HttpSession;

// 관리자 페이지 (role = ADMIN 만 들어올 수 있음)
@Controller
public class AdminController {

    private final AdminMapper adminMapper;

    public AdminController(AdminMapper adminMapper) {
        this.adminMapper = adminMapper;
    }

    @GetMapping("/admin")
    public String admin(HttpSession session, Model model) {
        MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);

        // 로그인 안 했으면 → 홈으로 (홈에서 "관리자 계정으로 로그인해 주세요" 알림)
        if (login == null) {
            return "redirect:/?denied=login";
        }

        // 로그인했지만 관리자가 아니면 → 홈으로 (홈에서 "접근 권한이 없어요" 알림)
        if (!MemberController.isAdmin(login)) {
            return "redirect:/?denied=role";
        }

        long real  = adminMapper.countAlertsTodayReal();
        long drill = adminMapper.countAlertsTodayDrill();

        model.addAttribute("adminName",   login.getNickname());
        model.addAttribute("memberTotal", adminMapper.countMembers());
        model.addAttribute("memberToday", adminMapper.countMembersToday());
        model.addAttribute("memberAlert", adminMapper.countAlertMembers());
        model.addAttribute("alertReal",   real);
        model.addAttribute("alertDrill",  drill);
        model.addAttribute("alertToday",  real + drill);

        return "admin/admin";   // templates/admin/admin.html
    }
}