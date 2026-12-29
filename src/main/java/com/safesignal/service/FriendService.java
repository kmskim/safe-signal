package com.safesignal.service;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.FriendMapper;

@Service
public class FriendService {
	
	private static final DateTimeFormatter DATE     = DateTimeFormatter.ofPattern("yyyy.MM.dd");
	private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("MM.dd HH:mm");
	
	/** 저장할 수 있는 안전 상태 : SAFE(안전해요), HELP(도와주세요) */
	private static final Set<String> SAFETY = Set.of("SAFE", "HELP");
	
	private final FriendMapper friendMapper;
	
	public FriendService(FriendMapper friendMapper) {
		this.friendMapper = friendMapper;
	}
	
	/** 친구 코드로 회원 찾기(띄어쓰기*하이픈 무시, 대문자로)*/
	public MemberDTO findByCode(String code) {
		String c = normalize(code);
		if (c == null) return null;
		return friendMapper.findMemberByCode(c);
		
	}
	
	/** a가 b를 친구로 갖고 있는지 확인*/
	public boolean isFriend(Long a, Long b) {
		return friendMapper.countFriend(a, b) > 0;
		
	}
	
	/**
	 * 서로 친구 추가 : 성공하면 null, 실패하면 이유 문장
	 * 나 -> 친구, 친구 -> 나 두 줄을 한 번에 저장(둘 중 하나만 저장되는 일 없게 트랜잭션)
	 */
	@Transactional
	public String addMutual(Long myNum, String code) {
		MemberDTO target = findByCode(code);
		if(target == null) return "없는 친구 코드입니다. 코드를 다시 확인해 주세요.";
		if(target.getMemberNum().equals(myNum)) return "내 친구 코드입니다. 친구의 QR코드를 찍어주세요.";
		if(isFriend(myNum, target.getMemberNum()) && isFriend(target.getMemberNum(), myNum)) {
			return "이미 친구입니다.";
		}
		
		friendMapper.insertFriend(myNum, target.getMemberNum());  // 나 -> 친구
		friendMapper.insertFriend(target.getMemberNum(), myNum); // 친구 -> 나
			return null;
	}
	
	/**
	 * 친구 삭제 : 성공하면 null, 실패하면 이유 문장으로
	 * 나->친구, 친구->나 둘다 삭제
	 */
	@Transactional
	public String removeFriend(Long myNum, Long friendNum) {
		if(friendNum == null) return "삭제할 친구를 다시 선택해 주세요.";
		if(friendNum.equals(myNum)) return "나 자신은 삭제할 수 없어요.";
		if(!isFriend(myNum, friendNum) && !isFriend(friendNum, myNum)) {
			
		}
		friendMapper.deleteFriend(myNum, friendNum);
		return null;
	}
	
	/**
	 * 내 친구 목록
	 * 날짜는 화면에 바로 쓸 수 있게 글자로 바꿔서 돌려줌
	 *  friendSince  -> 2026.12.26
	 *  safetyUpdatedAt -> 12.26 13:19
	 *  안전 상태가 비어 있으면 "UNKNOWN(아직 확인 안한 상태)
	 */
	public List<Map<String, Object>> getFriends(Long myNum){
		List<Map<String, Object>> list = friendMapper.findFriends(myNum);
		for(Map<String, Object> f : list) {
			f.put("friendSince", fmt(f.get("friendSince"), DATE));
			f.put("safetyUpdatedAt", fmt(f.get("safetyUpdatedAt"), DATE_TIME));
			if(f.get("safetyStatus") == null) {
				f.put("safetyStatus", "UNKNOWN");
			}
		}
		return list;
	}
	
	/**
	 * 내 안전 상태 바꾸기 : 성공하면 null, 실패하면 이유 문장
	 * SAFE, HELP 말고 다른 값은 저장하지 않음
	 */
	public String setSafety(Long myNum, String status) {
		String s = status == null ? "" : status.trim().toUpperCase();
		if(!SAFETY.contains(s)) return "안전 상태를 다시 선택해 주세요.";
		friendMapper.updateSafety(myNum, s);
		return null;
		
	}
	
	/**
	 * 내 안전 상태 읽기
	 *   safetyStatus    -> SAFE / HELP / UNKNOWN(아직 안 누름)
	 *   safetyUpdatedAt -> 12.26 13.19(없으면 null)
	 */
	public Map<String, Object> getMySafety(Long myNum) {
		Map<String, Object> row = friendMapper.findMySafety(myNum);
		Map<String, Object> result = new HashMap<>();
		Object status = row == null ? null : row.get("safetyStatus");
		result.put("safetyStatus", status == null ? "UNKNOWN" : status);
		result.put("safetyUpdateAt", row == null ? null : fmt(row.get("safetyUpdatedAt"), DATE_TIME));
		return result;
		}
	
	
	/** DB 날짜 값을 글자로(같이 없으면 null) */
	private String fmt(Object value, DateTimeFormatter pattern) {
		if(value == null) return null;
		if(value instanceof Timestamp t) return t.toLocalDateTime().format(pattern);
		if(value instanceof LocalDateTime d) return d.format(pattern);
		return value.toString();
		
	}
	
	
	/** 코드 정리 : 띄어쓰기*하이픈 제거, 대문자, 8자리가 아니면 null */
	private String normalize(String code) {
		if(code == null) return null;
		String c = code.replaceAll("[\\s-]","").toUpperCase();
		return c.length() == 8 ? c : null;
	}
	
	
}
