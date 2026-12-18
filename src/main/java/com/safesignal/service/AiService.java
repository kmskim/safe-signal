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
                            "너는 J-Safe의 개발 중인 AI 도우미다. "
                            + "답변은 반드시 " + answerLanguage + "로 작성한다. "
                            + "간결하고 이해하기 쉬운 문장을 사용한다. "
                            + "현재는 개발 시연이므로 실제 재난 판단이나 "
                            + "대피 경로를 안내하지 않는다. "
                            + "실제 재난은 공식 기관의 안내를 확인하도록 한다.")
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