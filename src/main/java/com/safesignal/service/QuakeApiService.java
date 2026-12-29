package com.safesignal.service;

import java.util.Arrays;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.safesignal.domain.QuakeDto;

@Service
public class QuakeApiService {
    private static final String URL =
        "https://api.p2pquake.net/v2/history?codes=551&limit=10";

    private final RestTemplate restTemplate = new RestTemplate();

    public List<QuakeDto> fetchQuakes() {
        QuakeDto[] result = restTemplate.getForObject(URL, QuakeDto[].class);
        return Arrays.asList(result);
    }

}