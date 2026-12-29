package com.safesignal.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

import com.safesignal.domain.MemberDTO;
import com.safesignal.service.FriendService;

import jakarta.servlet.http.HttpSession;

@Controller
@RequestMapping("/friend")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    // QR을 찍으면 열리는 친구 추가 확인 화면
    @GetMapping("/add")
    public String addPage() {
        return "friend/add";   // templates/friend/add.html
    }

    // 확인 화면에서 상대 정보 미리 보기
    @GetMapping("/api/preview")
    @ResponseBody
    public Map<String, Object> preview(@RequestParam(name = "code", required = false) String code,
                                       HttpSession session) {
        Map<String, Object> result = new HashMap<>();
        MemberDTO target = friendService.findByCode(code);
        if (target == null) {
            result.put("ok", false);
            result.put("message", "없는 친구코드예요. 코드를 다시 확인해 주세요.");
            return result;
        }

        result.put("ok", true);
        result.put("nickname", target.getNickname());
        result.put("friendCode", target.getFriendCode());

        MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);
        result.put("loggedIn", login != null);
        if (login != null) {
            result.put("self", login.getMemberNum().equals(target.getMemberNum()));
            result.put("alreadyFriend",
                    friendService.isFriend(login.getMemberNum(), target.getMemberNum())
                 && friendService.isFriend(target.getMemberNum(), login.getMemberNum()));
        }
        return result;
    }

    // "예" → 서로 친구 추가
    @PostMapping("/api/add")
    @ResponseBody
    public Map<String, Object> add(@RequestParam(name = "code", required = false) String code,
                                   HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "needLogin", true, "message", "로그인이 필요해요.");
        }

        String error = friendService.addMutual(login.getMemberNum(), code);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        MemberDTO target = friendService.findByCode(code);
        return Map.of("ok", true, "nickname", target.getNickname());
    }

    // 내 친구 목록 (+ 내 친구코드, 내 안전 상태)
    @GetMapping("/api/list")
    @ResponseBody
    public Map<String, Object> list(HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "needLogin", true, "message", "로그인이 필요해요.");
        }

        List<Map<String, Object>> friends = friendService.getFriends(login.getMemberNum());
        Map<String, Object> mine = friendService.getMySafety(login.getMemberNum());

        Map<String, Object> result = new HashMap<>();
        result.put("ok", true);
        result.put("myCode", login.getFriendCode());                     // 내 친구코드
        result.put("mySafety", mine.get("safetyStatus"));                // 내 안전 상태
        result.put("mySafetyUpdatedAt", mine.get("safetyUpdatedAt"));    // 내가 바꾼 시각
        result.put("count", friends.size());
        result.put("friends", friends);
        return result;
    }

    // 내 안전 상태 바꾸기 (status: SAFE 또는 HELP)
    @PostMapping("/api/safety")
    @ResponseBody
    public Map<String, Object> safety(@RequestParam(name = "status", required = false) String status,
                                      HttpSession session) {
        MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);
        if (login == null) {
            return Map.of("ok", false, "needLogin", true, "message", "로그인이 필요해요.");
        }

        String error = friendService.setSafety(login.getMemberNum(), status);
        if (error != null) {
            return Map.of("ok", false, "message", error);
        }

        Map<String, Object> mine = friendService.getMySafety(login.getMemberNum());
        Map<String, Object> result = new HashMap<>();
        result.put("ok", true);
        result.put("mySafety", mine.get("safetyStatus"));
        result.put("mySafetyUpdatedAt", mine.get("safetyUpdatedAt"));
        return result;
    }
    
    // 친구 삭제(friendNum : 지울 친구 회원 번호)
    @PostMapping("/api/delete")
    @ResponseBody
    public Map<String, Object> delete(@RequestParam(name = "friendNum", required = false) Long friendNum,
    									HttpSession session){
    	
    	MemberDTO login = (MemberDTO) session.getAttribute(MemberController.LOGIN_MEMBER);
    	if(login == null) {
    		return Map.of("ok", false, "needLogin", true, "message", "로그인이 필요해요.");
    	}
    	
    	String error = friendService.removeFriend(login.getMemberNum(), friendNum);
    	if(error != null) {
    		return Map.of("ok", false, "message", error);
    		
    	}
    	return Map.of("ok", true);
    }
}