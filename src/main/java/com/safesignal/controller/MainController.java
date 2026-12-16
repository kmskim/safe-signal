package com.safesignal.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class MainController {

    @GetMapping("/")
    public String home(){
    	
    	//eqweoipqe
        return "main";
    }
    
    // 1.main //완성본
    // 2. de -- 개발용 1차 합치고
    //3. 개인 로컬 작업ㅇ을하고 
 }
