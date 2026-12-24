package com.safesignal.config;

import java.util.concurrent.Executor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "alertExecutor")
    public Executor alertExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(2);          // 평소 일하는 스레드 2개
        ex.setMaxPoolSize(5);           // 몰리면 최대 5개까지
        ex.setQueueCapacity(100);       // 대기줄 100개
        ex.setThreadNamePrefix("alert-"); // 로그에서 스레드 이름으로 구분하려고
        return ex;
    }
}