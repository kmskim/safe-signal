package com.safesignal.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType0Font;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

@Service
public class PdfService {

    // =========================
    // 1. 언어별 폰트
    // =========================

    private PDFont loadFont(
            PDDocument document, String language)
            throws IOException {

        String fontName = switch (language) {

            case "ko" -> "NanumGothic-Regular.ttf";
            case "ja" -> "MPLUS1p-Regular.ttf";
            case "zh" -> "ZCOOLQingKeHuangYou-Regular.ttf";
            default -> null;

        };

        if (fontName == null) {
            return new PDType1Font(
                Standard14Fonts.FontName.HELVETICA
            );
        }

        try (InputStream fontStream =
                new ClassPathResource(
                    "fonts/" + fontName
                ).getInputStream()) {

            return PDType0Font.load(document, fontStream);
        }
    }


    // =========================
    // 2. 언어별 PDF 문구
    // =========================

    private String[] getGuideText(String language) {

        return switch (language) {

            case "ko" -> new String[] {

                "긴급 안전 가이드",
                "시연용 문서",
                "소방 및 구급",
                "경찰",
                "체류 지역: 미연동",
                "생성일: " + LocalDate.now(),
                "재난 행동요령",
                "지진",
                "머리를 보호하고 튼튼한 책상 아래 등 안전한 곳에서 몸을 보호하세요.",
                "쓰나미",
                "해안에서 강하거나 긴 흔들림을 느끼거나 쓰나미 경보가 발령되면 즉시 높은 곳으로 대피하세요. 경보 해제까지 머무르세요.",
                "태풍",
                "안전한 실내에 머물고 지자체의 대피 안내를 따르세요.",
                "폭우",
                "위험 지역에서 벗어나 공식 대피 안내를 따르세요.",
                "긴급 의사소통",
                "도와주세요.",
                "대피소는 어디인가요?",
                "구급차를 불러주세요.",
                "찜한 대피소 및 지역 정보",
                "대피소 데이터 연동 전입니다.",
                "실제 재난 시에는 공식 기관의 최신 안내를 따르세요."

            };

            case "ja" -> new String[] {

                "緊急防災ガイド",
                "テスト用文書",
                "消防・救急",
                "警察",
                "滞在地域: 未連携",
                "作成日: " + LocalDate.now(),
                "災害時の行動指針",
                "地震",
                "頭を守り、丈夫な机の下など安全な場所で身を守ってください。",
                "津波",
                "海岸で強い揺れや長い揺れを感じた時、または津波警報が出た時は直ちに高台へ避難し、解除まで待機してください。",
                "台風",
                "安全な屋内にとどまり、自治体の避難情報に従ってください。",
                "大雨",
                "危険な場所から離れ、公的な避難情報に従ってください。",
                "緊急時の会話",
                "助けを求める",
                "避難所を探す",
                "救急車を呼ぶ",
                "お気に入りの避難所と地域情報",
                "避難所データはまだ連携されていません。",
                "災害時は公的機関の最新情報に従ってください。"

            };

            case "zh" -> new String[] {

                "紧急安全指南",
                "测试文档",
                "消防和急救",
                "警察",
                "所在地区: 尚未连接",
                "生成日期: " + LocalDate.now(),
                "灾害应对指南",
                "地震",
                "保护头部，在坚固的桌子下等安全地点躲避。",
                "海啸",
                "在海岸感到强烈或持续震动，或收到海啸警报时，立即前往高处，等待警报解除。",
                "台风",
                "留在安全的室内，遵循当地政府的疏散指示。",
                "暴雨",
                "离开危险区域，遵循官方疏散指示。",
                "紧急沟通用语",
                "请帮助我。",
                "避难所在哪里？",
                "请叫救护车。",
                "收藏的避难所和地区信息",
                "避难所数据尚未连接。",
                "发生灾害时，请遵循官方机构发布的最新指示。"

            };

            default -> new String[] {

                "Emergency Safety Guide",
                "Demo Document",
                "Fire and Ambulance",
                "Police",
                "Region: Not connected",
                "Created: " + LocalDate.now(),
                "Disaster Safety Guidelines",
                "Earthquake",
                "Protect your head and shelter under a sturdy table if indoors.",
                "Tsunami",
                "After strong or long coastal shaking or a tsunami warning, evacuate to high ground immediately. Stay until warnings end.",
                "Typhoon",
                "Stay indoors if safe and follow local evacuation instructions.",
                "Heavy rain",
                "Leave dangerous areas and follow official evacuation guidance.",
                "Emergency Communication",
                "Please help me.",
                "Where is the evacuation shelter?",
                "Please call an ambulance.",
                "Saved Shelters and Regional Information",
                "Shelter data is not yet connected.",
                "During a disaster, follow the latest official instructions."

            };
        };
    }


    // =========================
    // 3. 사각형 배경 그리기
    // =========================

    private void drawBox(
            PDPageContentStream content,
            float x, float y,
            float width, float height,
            String color) throws IOException {

        content.setNonStrokingColor(Color.decode(color));

        content.addRect(
            x,
            PDRectangle.A4.getHeight() - y - height,
            width,
            height
        );

        content.fill();
    }


    // =========================
    // 4. 글자 출력
    // =========================

    private void drawText(
            PDPageContentStream content,
            PDFont font, float size,
            float x, float y,
            String text, String color)
            throws IOException {

        content.beginText();

        content.setFont(font, size);

        content.setNonStrokingColor(Color.decode(color));

        content.newLineAtOffset(
            x,
            PDRectangle.A4.getHeight() - y
        );

        content.showText(text);

        content.endText();
    }


    // =========================
    // 5. 자동 줄바꿈
    // =========================

    private List<String> wrapText(
            String text, PDFont font,
            float size, float maxWidth)
            throws IOException {

        List<String> lines = new ArrayList<>();

        String remaining = text.strip();

        while (!remaining.isEmpty()) {

            int end = 0;

            for (int i = 0; i < remaining.length();) {

                i = remaining.offsetByCodePoints(i, 1);

                String part = remaining.substring(0, i);

                float width =
                    font.getStringWidth(part) / 1000 * size;

                if (width > maxWidth) {
                    break;
                }

                end = i;
            }

            if (end == 0) {
                end = remaining.offsetByCodePoints(0, 1);
            }

            if (end < remaining.length()) {

                int space =
                    remaining.lastIndexOf(' ', end - 1);

                if (space > 0 && space >= end / 2) {
                    end = space;
                }
            }

            lines.add(
                remaining.substring(0, end).strip()
            );

            remaining =
                remaining.substring(end).strip();
        }

        return lines;
    }


    // =========================
    // 6. PDF 파일 생성
    // =========================

    public byte[] createDemoPdf(String language)
            throws IOException {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream output =
                     new ByteArrayOutputStream()) {

            PDPage page = new PDPage(PDRectangle.A4);

            document.addPage(page);

            PDFont font = loadFont(document, language);

            PDFont japaneseFont =
                loadFont(document, "ja");

            PDFont bold = new PDType1Font(
                Standard14Fonts.FontName.HELVETICA_BOLD
            );

            PDFont english = new PDType1Font(
                Standard14Fonts.FontName.HELVETICA
            );

            String[] texts = getGuideText(language);

            try (PDPageContentStream content =
                    new PDPageContentStream(document, page)) {


                // 상단 빨간색 헤더

                drawBox(content, 0, 0,
                    page.getMediaBox().getWidth(),
                    92, "#A72D37");

                drawText(content, bold, 20,
                    42, 32, "J-Safe.", "#FFFFFF");

                drawText(content, font, 10,
                    420, 30, texts[1], "#FFFFFF");

                drawText(content, font, 25,
                    42, 70, texts[0], "#FFFFFF");


                // 119 긴급 연락처

                drawBox(content, 42, 107,
                    249, 91, "#FAEEEE");

                drawText(content, font, 12,
                    58, 127, texts[2], "#A72D37");

                drawText(content, bold, 52,
                    58, 178, "119", "#A72D37");


                // 110 긴급 연락처

                drawBox(content, 303, 107,
                    250, 91, "#F2F5F7");

                drawText(content, font, 12,
                    319, 127, texts[3], "#1D3852");

                drawText(content, bold, 52,
                    319, 178, "110", "#1D3852");


                // 체류 지역 및 생성 날짜

                drawText(content, font, 10,
                    42, 220, texts[4], "#52616F");

                drawText(content, font, 10,
                    340, 220, texts[5], "#52616F");


                // 재난 행동요령 제목

                drawBox(content, 42, 239,
                    4, 17, "#A72D37");

                drawText(content, font, 15,
                    55, 253, texts[6], "#1D3852");


                // 재난별 행동요령 카드

                float y = 267;

                for (int i = 7; i <= 13; i += 2) {

                    String title = texts[i];

                    String description = texts[i + 1];

                    List<String> lines = wrapText(
                        description, font, 10.5f, 382
                    );

                    float rowHeight = Math.max(
                        47, lines.size() * 14 + 16
                    );

                    drawBox(content, 42, y,
                        511, rowHeight, "#F5F6F7");

                    drawBox(content, 42, y,
                        100, rowHeight, "#E8ECEF");

                    drawText(content, font, 12,
                        53, y + 27, title, "#1D3852");

                    float textY = y + 17;

                    for (String line : lines) {

                        drawText(content, font, 10.5f,
                            155, textY, line, "#263746");

                        textY += 14;
                    }

                    y += rowHeight + 7;
                }


                // 긴급 의사소통

                y += 17;

                drawBox(content, 42, y,
                    4, 17, "#A72D37");

                drawText(content, font, 15,
                    55, y + 14, texts[15], "#1D3852");

                y += 26;

                String[] japanese = {
                    "助けてください。",
                    "避難所はどこですか？",
                    "救急車を呼んでください。"
                };

                for (int i = 0; i < japanese.length; i++) {

                    drawBox(content, 42, y,
                        511, 36, "#F2F5F7");

                    drawText(content, font, 10,
                        53, y + 23,
                        texts[16 + i], "#52616F");

                    drawText(content, japaneseFont, 13,
                        260, y + 23,
                        japanese[i], "#1D3852");

                    y += 41;
                }


                // 찜한 대피소 및 지역 정보

                y += 15;

                drawBox(content, 42, y,
                    4, 17, "#A72D37");

                drawText(content, font, 14,
                    55, y + 14, texts[19], "#1D3852");

                y += 27;

                drawBox(content, 42, y,
                    511, 54, "#F2F5F7");

                drawText(content, font, 10,
                    56, y + 17,
                    texts[20], "#1D3852");

                float noteY = y + 33;

                for (String line : wrapText(
                        texts[21], font, 10, 480)) {

                    drawText(content, font, 10,
                        56, noteY, line, "#52616F");

                    noteY += 14;
                }


                // 공식 출처

                drawBox(content, 42, 773,
                    511, 1, "#D7DFE5");

                drawText(content, english, 8,
                    42, 789,
                    "JMA: https://www.jma.go.jp/jma/en/",
                    "#52616F");

                drawText(content, english, 8,
                    42, 802,
                    "JNTO: https://www.jnto.go.jp/safety-tips/",
                    "#52616F");

                drawText(content, english, 8,
                    42, 815,
                    "https://www.jnto.go.jp/emergency/index.html",
                    "#52616F");

                drawText(content, bold, 10,
                    510, 815, "J-Safe.", "#1D3852");

            }

            document.save(output);

            return output.toByteArray();
        }
    }
}