package com.safesignal.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.safesignal.domain.MemberDTO;
import com.safesignal.mapper.FriendMapper;

@Service
public class FriendService {
	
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
	
	/** 코드 정리 : 띄어쓰기*하이픈 제거, 대문자, 8자리가 아니면 null */
	private String normalize(String code) {
		if(code == null) return null;
		String c = code.replaceAll("[\\s-]","").toUpperCase();
		return c.length() == 8 ? c : null;
	}
	
	
}
