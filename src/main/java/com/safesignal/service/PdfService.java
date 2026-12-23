package com.safesignal.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;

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

    // 언어별 폰트 불러오기
    private PDFont loadFont(PDDocument document, String language)
            throws IOException {

        String fontName = switch (language) {

            case "ko" -> "NanumGothic-Regular.ttf";
            case "ja" -> "MPLUS1p-Regular.ttf";
            case "zh" -> "ZCOOLQingKeHuangYou-Regular.ttf";
            default -> null;

        };

        // 영어 기본 폰트
        if (fontName == null) {
            return new PDType1Font(
                Standard14Fonts.FontName.HELVETICA
            );
        }

        // resources/fonts 폴더에서 폰트 읽기
        try (InputStream fontStream =
                new ClassPathResource(
                    "fonts/" + fontName
                ).getInputStream()) {

            return PDType0Font.load(document, fontStream);

        }
    }


    // 언어별 PDF 내용
    private String[] getGuideText(String language) {

        return switch (language) {

            case "ko" -> new String[] {
                "개인 안전 가이드",
                "문서 생성일: " + LocalDate.now(),
                "1. 찜한 대피소",
                "2. 상황별 행동요령",
                "3. 긴급 의사소통 문장",
                "4. 지역별 대피소 정보",
                "테스트 문서입니다."
            };

            case "ja" -> new String[] {
                "個人防災ガイド",
                "作成日: " + LocalDate.now(),
                "1. お気に入りの避難所",
                "2. 災害時の行動指針",
                "3. 緊急時の会話",
                "4. 地域の避難所情報",
                "テスト用の文書です。"
            };

            case "zh" -> new String[] {
                "个人安全指南",
                "生成日期: " + LocalDate.now(),
                "1. 收藏的避难所",
                "2. 灾害应对指南",
                "3. 紧急沟通用语",
                "4. 地区避难所信息",
                "此文档仅供测试。"
            };

            default -> new String[] {
                "Personal Safety Guide",
                "Created: " + LocalDate.now(),
                "1. Saved Shelters",
                "2. Disaster Safety Guidelines",
                "3. Emergency Communication",
                "4. Regional Shelter Information",
                "Test document - not for emergency use."
            };

        };
    }


    // PDF 파일 생성
    public byte[] createDemoPdf(String language)
            throws IOException {

        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream output =
                     new ByteArrayOutputStream()) {

            PDPage page = new PDPage(PDRectangle.A4);

            document.addPage(page);

            PDFont font = loadFont(document, language);

            String[] texts = getGuideText(language);

            try (PDPageContentStream content =
                    new PDPageContentStream(document, page)) {

                // 서비스 이름
                content.beginText();

                content.setFont(
                    new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                    ),
                    32
                );

                content.newLineAtOffset(50, 770);
                content.showText("J-Safe");

                content.endText();


                // 안전 가이드 본문
                content.beginText();

                content.setFont(font, 15);
                content.newLineAtOffset(50, 710);

                for (String text : texts) {

                    content.showText(text);
                    content.newLineAtOffset(0, -35);

                }

                content.endText();

            }

            document.save(output);

            return output.toByteArray();

        }
    }
}