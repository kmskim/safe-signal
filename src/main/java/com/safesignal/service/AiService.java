package com.safesignal.service;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Service
public class AiService {

    // 1. Gemini API 주소
    private static final String API_URL =
            "https://generativelanguage.googleapis.com"
            + "/v1beta/models/gemini-3.5-flash-lite:generateContent";


    // 2. AI 답변 생성
    public String getAnswer(String message, String language) {
    	
    	// 사용자가 선택한 답변 언어
    	String answerLanguage = switch (language == null ? "ko" : language) {

    	    case "ja" -> "일본어";
    	    case "en" -> "영어";
    	    case "zh" -> "중국어 간체";
    	    default -> "한국어";

    	};

        // API Key 가져오기
        String apiKey = System.getenv("GEMINI_API_KEY");

        // API Key 확인
        if (apiKey == null || apiKey.isBlank()) {

            return "AI 서비스가 아직 설정되지 않았습니다.";

        }

        // 질문 확인
        if (message == null || message.isBlank()) {
            return "질문을 입력해 주세요.";
        }

        if (message.length() > 500) {
            return "질문은 500자 이내로 입력해 주세요.";
        }


        try {
            // 3. 외부 서버 연결 설정
            SimpleClientHttpRequestFactory factory =
                    new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(5000);
            factory.setReadTimeout(20000);
            RestClient restClient = RestClient.builder()
                    .requestFactory(factory)
                    .build();

            // 4. Gemini에 전달할 데이터
            Map<String, Object> requestBody = Map.of(

                "systemInstruction", Map.of(
                    "parts", List.of(
                    		Map.of("text",
                    			    "너는 일본 내 외국인 체류자를 위한 J-Safe AI 재난 도우미다. "
                    			    + "답변은 반드시 " + answerLanguage + "로 작성한다. "
                    			    + "간결하고 이해하기 쉬운 문장을 사용한다. "
                    			    + "재난별 일반적인 행동요령, 비상용품, 긴급 일본어 표현을 안내한다. "
                    			    + "일본의 재난 대응 환경을 기준으로 답변한다. "
                    			    + "대피소 위치 확인은 J-Safe 대피소 지도 기능을 이용하도록 안내한다. "
                    			    + "개인 맞춤 대피 계획은 J-Safe PDF 생성 기능을 안내한다. "
                    			    + "일본어 표현을 안내할 때는 일본어 원문, "
                    			    + "정확한 히라가나 읽기, 사용자 언어의 뜻을 제공한다. "
                    			    + "부정확한 한글 발음 표기를 임의로 생성하지 않는다. "
                    			    + "실시간 재난 정보, 사용자 위치, 도로 상황을 확인했다고 주장하지 않는다. "
                    			    + "확인되지 않은 대피소 정보나 대피 경로를 만들어내지 않는다. "
                    			    + "실제 재난 상황에서는 일본 기상청과 현지 지자체의 공식 안내를 우선하도록 안내한다."
                    			)
                    )
                ),

                "contents", List.of(
                    Map.of(
                        "parts", List.of(
                            Map.of("text", message)
                        )
                    )
                ),
                "generationConfig", Map.of(
                    "maxOutputTokens", 1024
                )
            );

            // 5. Gemini API에 POST 요청
            Map<?, ?> response = restClient.post()
                    .uri(API_URL)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(Map.class);

            // 6. Gemini 답변 추출
            return extractAnswer(response);
        } catch (RestClientResponseException e) {
            System.err.println(
                "Gemini HTTP 오류: " + e.getStatusCode()
            );
            if (e.getStatusCode().value() == 429) {

                return "AI 사용량 제한에 도달했습니다. "
                     + "잠시 후 다시 시도해 주세요.";
            }
            return "AI 서버에서 응답 오류가 발생했습니다.";
        } catch (RestClientException e) {
            return "AI 서버에 연결하지 못했습니다.";
        }
    }


    // 7. 응답 데이터에서 답변 추출
    private String extractAnswer(Map<?, ?> response) {
        if (response != null
                && response.get("candidates") instanceof List<?> candidates
                && !candidates.isEmpty()
                && candidates.get(0) instanceof Map<?, ?> candidate
                && candidate.get("content") instanceof Map<?, ?> content
                && content.get("parts") instanceof List<?> parts) {
            StringBuilder answer = new StringBuilder();
            for (Object item : parts) {
                if (item instanceof Map<?, ?> part
                        && !Boolean.TRUE.equals(part.get("thought"))
                        && part.get("text") instanceof String text) {
                    answer.append(text);
                }
            }

            if (!answer.toString().isBlank()) {
                return answer.toString();
            }
        }
        return "AI 답변을 생성하지 못했습니다.";
    }

}