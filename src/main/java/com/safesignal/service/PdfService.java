package com.safesignal.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.safesignal.domain.PersonalPlanDTO;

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

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.awt.image.BufferedImage;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;

import org.apache.pdfbox.pdmodel.interactive.action.PDActionURI;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDAnnotationLink;
import org.apache.pdfbox.pdmodel.interactive.annotation.PDBorderStyleDictionary;

@Service
public class PdfService {
	
	private final MapImageService mapImageService;

	public PdfService(MapImageService mapImageService) {
	    this.mapImageService = mapImageService;
	}

    // =========================
    // 1. 언어별 폰트
    // =========================

    private PDFont loadFont(
            PDDocument document, String language)
            throws IOException {

        String fontName = switch (language) {

            case "ko" -> "NanumGothic-Regular.ttf";
            case "ja" -> "MPLUS1p-Regular.ttf";
            case "zh" -> "NotoSansSC-Regular.ttf";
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
 // =========================
 // 7. 공통 재난 행동요령 PDF
 // =========================
 public byte[] createGuidePdf(String language) throws IOException {

     JsonMapper mapper = JsonMapper.builder().build();
     JsonNode data;

     try (InputStream input = new ClassPathResource(
             "static/data/guide-data.json").getInputStream()) {
         data = mapper.readTree(input).path(language);
     }

     JsonNode pdf = data.path("pdfGuide");
     JsonNode guides = data.path("guides");
     JsonNode phaseTitles = data.path("phaseTitles");
     JsonNode disasters = pdf.path("disasters");
     JsonNode commonItems = pdf.path("commonItems");

     if (!pdf.isObject() || commonItems.size() != 6
             || phaseTitles.size() != 3) {
         throw new IOException("PDF 가이드 데이터가 올바르지 않습니다.");
     }

     String[] types = {"quake", "tsunami", "typhoon", "rain"};
     String[] englishNames = {"EARTHQUAKE", "TSUNAMI", "TYPHOON", "HEAVY RAIN"};

     String red = "#A72D37";
     String navy = "#203B57";
     String muted = "#52616F";
     String pale = "#F3F5F7";
     String rose = "#FAEEEE";
     String border = "#D9E1E6";
     String ink = "#243746";

     try (PDDocument document = new PDDocument();
          ByteArrayOutputStream output = new ByteArrayOutputStream()) {

         PDPage page = new PDPage(PDRectangle.A4);
         document.addPage(page);

         PDFont font = loadFont(document, language);
         PDFont bold = new PDType1Font(
             Standard14Fonts.FontName.HELVETICA_BOLD
         );

         float pageWidth = PDRectangle.A4.getWidth();
         float margin = 35;
         float width = pageWidth - margin * 2;

         try (PDPageContentStream content =
                 new PDPageContentStream(document, page)) {

             // 1. 상단 브랜드 헤더
             drawBox(content, 0, 0, pageWidth, 112, red);

             drawText(content, bold, 20,
                 margin, 30, "J-Safe.", "#FFFFFF");

             drawGuideRightText(content, bold, 9,
                 pageWidth - margin, 27,
                 "DISASTER ACTION GUIDE / "
                     + language.toUpperCase(java.util.Locale.ROOT),
                 "#FFFFFF");

             drawGuideFitText(content, font, 28, 20,
                 margin, 70, width,
                 pdf.path("title").asString(), "#FFFFFF");

             drawGuideFitText(content, font, 11, 9,
                 margin, 92, width,
                 pdf.path("subtitle").asString(), "#F1E6E9");

             drawBox(content, margin, 113, width, 2, "#D8A7AA");

             // 2. 공통 비상 준비물
             drawGuidePanel(content,
                 margin, 130, width, 79, 7, pale, border);

             drawGuideFitText(content, font, 15, 12,
                 margin + 15, 151, 310,
                 pdf.path("preparationTitle").asString(), navy);

             drawGuideRightText(content, font, 9.5f,
                 pageWidth - margin - 15, 151,
                 pdf.path("preparationHint").asString(), muted);

             float itemWidth = (width - 30) / 3;

             for (int i = 0; i < 6; i++) {
                 float x = margin + 15 + (i % 3) * itemWidth;
                 float y = 174 + (i / 3) * 21;

                 // 체크박스
                 drawGuidePanel(content,
                     x, y - 9, 9, 9, 1,
                     "#FFFFFF", red);

                 drawGuideFitText(content, font, 11, 9.5f,
                     x + 15, y, itemWidth - 17,
                     commonItems.get(i).asString(), ink);
             }

             // 3. 재난별 2×2 카드
             float gap = 11;
             float cardWidth = (width - gap) / 2;
             float cardHeight = 232;

             for (int i = 0; i < types.length; i++) {

                 String type = types[i];

                 JsonNode card = disasters.path(type);
                 JsonNode summaries = card.path("phaseSummary");

                 if (summaries.size() != 3) {
                     throw new IOException("재난 요약 데이터 누락: " + type);
                 }

                 float x = margin + (i % 2) * (cardWidth + gap);
                 float y = 222 + (i / 2) * (cardHeight + gap);

                 // 카드 배경 및 제목 영역
                 drawGuidePanel(content,
                     x, y, cardWidth, cardHeight, 7,
                     "#FFFFFF", border);

                 drawGuidePanel(content,
                     x + 1, y + 1, cardWidth - 2, 43, 6,
                     pale, null);

                 drawText(content, bold, 12,
                     x + 13, y + 27, "0" + (i + 1), red);

                 drawBox(content,
                     x + 36, y + 13, 0.7f, 19, border);

                 // 재난 이름
                 String label = guides.path(type).path("label").asString();

                 float titleWidth = "en".equals(language)
                     ? cardWidth - 58
                     : cardWidth - 145;

                 drawGuideFitText(content, font, 18, 12,
                     x + 46, y + 27, titleWidth, label, navy);

                 if (!"en".equals(language)) {
                     drawGuideRightText(content, bold, 8,
                         x + cardWidth - 11, y + 26,
                         englishNames[i], muted);
                 }

                 // 발생 전 / 중 / 후
                 for (int j = 0; j < 3; j++) {

                     float textY = y + 63 + j * 48;

                     drawGuideFitText(content, font, 10.5f, 9,
                         x + 13, textY, 43,
                         phaseTitles.get(j).asString(),
                         j == 1 ? red : navy);

                     drawGuideParagraph(content, font,
                         x + 59, textY,
                         cardWidth - 73,
                         summaries.get(j).asString(),
                         ink, 10.6f, 9.5f, 14, 3);
                 }

                 // 재난별 추가 준비물
                 drawGuidePanel(content,
                     x + 11, y + cardHeight - 29,
                     cardWidth - 22, 20, 3,
                     rose, null);

                 drawGuideFitText(content, font, 9, 8,
                     x + 17, y + cardHeight - 15, 53,
                     pdf.path("extraPrepLabel").asString(), red);

                 drawGuideFitText(content, font, 9.3f, 8.5f,
                     x + 72, y + cardHeight - 15,
                     cardWidth - 84,
                     card.path("extraPrep").asString(), ink);
             }

             // 4. 하단 주의사항
             drawGuidePanel(content,
                 margin, 708, width, 74, 6, rose, null);

             drawBox(content, margin, 708, 4, 74, red);

             drawText(content, font, 14,
                 margin + 14, 730,
                 pdf.path("warningTitle").asString(), red);

             drawGuideParagraph(content, font,
                 margin + 14, 750, width - 28,
                 pdf.path("warningText").asString(),
                 ink, 10.6f, 9.5f, 15, 2);

             // 5. 공식 정보 출처
             drawBox(content, margin, 796, width, 0.8f, border);

             String[] urls = {
                 "https://www.jma.go.jp/jma/kishou/books/jishintsunami/en/jishintsunami_en.pdf",
                 "https://www.jma.go.jp/jma/kishou/know/ame_chuui/ame_chuui_p10.html",
                 "https://www.gov-online.go.jp/article/201108/entry-8072.html"
             };

             JsonNode sources = pdf.path("sourceLabels");
             float sourceWidth = width / 3;

             for (int i = 0; i < 3; i++) {
                 float x = margin + i * sourceWidth;

                 drawGuideFitText(content, font, 8.2f, 7.5f,
                     x, 810, sourceWidth - 10,
                     sources.get(i).asString(), muted);

                 addGuideLink(page,
                     x, 800, sourceWidth - 10, 14, urls[i]);
             }

             // 6. 생성일 및 페이지 번호
             drawText(content, font, 8.8f,
                 margin, 825,
                 pdf.path("dateLabel").asString() + ": "
                     + LocalDate.now(), muted);

             drawGuideRightText(content, bold, 9,
                 pageWidth - margin, 825,
                 "J-Safe. | 01 / 01", navy);
         }

         document.save(output);
         return output.toByteArray();
     }
 }
     
  // =========================
  // 8. PDF 디자인 보조 메서드
  // =========================

  // 모서리가 둥근 카드 배경
  private void drawGuidePanel(
          PDPageContentStream content,
          float x, float y, float w, float h,
          float radius, String fill, String border)
          throws IOException {

      float top = PDRectangle.A4.getHeight() - y;
      float bottom = top - h;
      float right = x + w;
      float r = Math.min(radius, Math.min(w, h) / 2);
      float k = r * 0.55228475f;

      content.setNonStrokingColor(Color.decode(fill));

      content.moveTo(x + r, top);
      content.lineTo(right - r, top);
      content.curveTo(right - r + k, top, right,
          top - r + k, right, top - r);

      content.lineTo(right, bottom + r);
      content.curveTo(right, bottom + r - k,
          right - r + k, bottom, right - r, bottom);

      content.lineTo(x + r, bottom);
      content.curveTo(x + r - k, bottom, x,
          bottom + r - k, x, bottom + r);

      content.lineTo(x, top - r);
      content.curveTo(x, top - r + k,
          x + r - k, top, x + r, top);

      content.closePath();

      if (border != null) {
          content.setStrokingColor(Color.decode(border));
          content.setLineWidth(0.7f);
          content.fillAndStroke();
      } else {
          content.fill();
      }
  }

  // 오른쪽 정렬
  private void drawGuideRightText(
          PDPageContentStream content,
          PDFont font, float size,
          float right, float y,
          String text, String color)
          throws IOException {

      float textWidth = font.getStringWidth(text) / 1000 * size;

      drawText(content, font, size,
          right - textWidth, y, text, color);
  }

  // 영역에 맞게 글자 크기 조정
  private void drawGuideFitText(
          PDPageContentStream content,
          PDFont font, float size, float minSize,
          float x, float y, float maxWidth,
          String text, String color)
          throws IOException {

      float textWidth = font.getStringWidth(text) / 1000 * size;

      if (textWidth > maxWidth) {
          size = size * maxWidth / textWidth;
      }

      if (size < minSize) {
          throw new IOException("PDF 텍스트 영역 초과: " + text);
      }

      drawText(content, font, size, x, y, text, color);
  }

  // 최대 줄 수를 고려한 자동 줄바꿈
  private void drawGuideParagraph(
          PDPageContentStream content,
          PDFont font, float x, float y,
          float maxWidth, String text, String color,
          float size, float minSize,
          float lineHeight, int maxLines)
          throws IOException {

      while (size >= minSize) {

          List<String> lines = wrapText(
              text, font, size, maxWidth
          );

          if (lines.size() <= maxLines) {

              for (String line : lines) {
                  drawText(content, font, size,
                      x, y, line, color);

                  y += lineHeight;
              }

              return;
          }

          size -= 0.25f;
      }

      throw new IOException("PDF 문단 영역 초과: " + text);
  }

  // 공식 정보 출처 클릭 시 웹사이트 열기
  private void addGuideLink(
          PDPage page, float x, float y,
          float width, float height,
          String url) throws IOException {

      PDAnnotationLink link = new PDAnnotationLink();

      link.setRectangle(new PDRectangle(
          x,
          PDRectangle.A4.getHeight() - y - height,
          width,
          height
      ));

      PDBorderStyleDictionary border =
          new PDBorderStyleDictionary();

      border.setWidth(0);
      link.setBorderStyle(border);

      PDActionURI action = new PDActionURI();
      action.setURI(url);
      link.setAction(action);

      page.getAnnotations().add(link);
  
 }
//개인 맞춤 대피 계획서 PDF 생성
//기존 지도 테스트용
public byte[] createPersonalDemoPdf() throws IOException {

   BufferedImage map = mapImageService.createLocationMap(
       35.681236, 139.767125,
       35.684500, 139.759500
   );

   return createPersonalDemoPdf(map);
}

//전달받은 지도 이미지로 PDF 생성
public byte[] createPersonalDemoPdf(BufferedImage map)
        throws IOException {

    PersonalPlanDTO plan = new PersonalPlanDTO(
        "도쿄도 (예시)",
        "도쿄역 부근 (예시)",
        "예시 목적지",
        "실제 지정 대피소가 아닙니다.",
        35.681236,
        139.767125,
        35.684500,
        139.759500,
        true
    );

    return createPersonalPdf(map, plan);
}
//지역명 다국어 폰트 보완
private void drawPersonalMixedFitText(
     PDPageContentStream content,
     PDFont primaryFont,
     PDFont fallbackFont,
     float size, float minSize,
     float x, float y, float maxWidth,
     String text, String color) throws IOException {

 List<String> characters = new ArrayList<>();
 List<PDFont> fonts = new ArrayList<>();
 List<Float> widths = new ArrayList<>();

 float totalWidth = 0;

 for (int codePoint : text.codePoints().toArray()) {

     String character =
         new String(Character.toChars(codePoint));

     PDFont selectedFont = primaryFont;
     float charWidth;

     try {
         charWidth = primaryFont.getStringWidth(character) / 1000f;
     } catch (IllegalArgumentException e) {

         // 기본 폰트에 없는 문자는 보조 폰트 사용
         selectedFont = fallbackFont;

         try {
             charWidth =
                 fallbackFont.getStringWidth(character) / 1000f;
         } catch (IllegalArgumentException ex) {
             throw new IOException(
                 "지원되지 않는 지역명 문자: " + character, ex
             );
         }
     }

     characters.add(character);
     fonts.add(selectedFont);
     widths.add(charWidth);

     totalWidth += charWidth;
 }

 // 영역을 넘어가면 글자 크기 조정
 if (totalWidth * size > maxWidth) {
     size = maxWidth / totalWidth;
 }

 if (size < minSize) {
     throw new IOException("지역명 출력 영역 초과");
 }

 // 글자별로 적합한 폰트 적용
 for (int i = 0; i < characters.size(); i++) {

     drawText(content, fonts.get(i), size,
         x, y, characters.get(i), color);

     x += widths.get(i) * size;
 }
}
//기존 한국어 PDF 호출 유지
public byte[] createPersonalPdf(
     BufferedImage map, PersonalPlanDTO plan)
     throws IOException {

 return createPersonalPdf(map, plan, "ko");
}

//다국어 개인 맞춤 PDF 생성
public byte[] createPersonalPdf(
     BufferedImage map,
     PersonalPlanDTO plan,
     String language) throws IOException {

 // 지원 언어 확인
 if (!List.of("ko", "ja", "en", "zh").contains(language)) {
     language = "ko";
 }

 // 다국어 JSON 불러오기
 JsonNode root;

 try (InputStream input = new ClassPathResource(
         "static/data/personal-plan-data.json").getInputStream()) {

     root = JsonMapper.builder().build().readTree(input);
 }

 JsonNode text = root.path(language);
 JsonNode phrases = text.path("phrases");
 JsonNode japanese = root.path("japanesePhrases");

 if (!text.isObject()
         || phrases.size() != 3
         || japanese.size() != 3) {
     throw new IOException("개인 맞춤 PDF 데이터 오류");
 }

 // 위치 및 거리 계산
 long distance = Math.round(
     mapImageService.calculateDistance(
         plan.startLat(), plan.startLng(),
         plan.targetLat(), plan.targetLng()
     )
 );

 String directionsUrl = mapImageService.createDirectionsUrl(
     plan.targetLat(), plan.targetLng()
 );

 try (PDDocument document = new PDDocument();
      ByteArrayOutputStream output = new ByteArrayOutputStream()) {

     PDPage page = new PDPage(PDRectangle.A4);
     document.addPage(page);

     // 언어별 폰트
     PDFont font = loadFont(document, language);
     PDFont japaneseFont = language.equals("ja")
         ? font : loadFont(document, "ja");

     PDFont demoFont = plan.demo() && !language.equals("ko")
         ? loadFont(document, "ko") : font;

     PDFont shelterFont = plan.demo()
         ? demoFont : japaneseFont;

     PDFont bold = new PDType1Font(
         Standard14Fonts.FontName.HELVETICA_BOLD
     );

     String navy = "#203B57";
     String gray = "#657483";
     String black = "#25313C";
     String light = "#F2F5F7";
     String white = "#FFFFFF";
     String red = "#B42A34";

     float pageWidth = page.getMediaBox().getWidth();
     float pageHeight = page.getMediaBox().getHeight();
     float margin = 42;
     float width = pageWidth - margin * 2;

     try (PDPageContentStream content =
             new PDPageContentStream(document, page)) {

         // 1. 상단 헤더
         drawBox(content, 0, 0, pageWidth, 95, navy);

         drawText(content, bold, 20,
             42, 30, "J-Safe.", white);

         drawText(content, bold, 9,
             355, 28, "PERSONAL EVACUATION PLAN", white);

         drawGuideFitText(content, font, 24, 18,
             42, 72, 420, text.path("title").asText(), white);

         drawText(content, font, 10, 480, 72,
             text.path(plan.demo() ? "demo" : "personal").asText(),
             white);

         // 2. 체류 지역 및 출발지
         drawBox(content, 42, 108, width, 54, light);

         drawText(content, font, 10,
             55, 126, text.path("region").asText(), gray);

         String regionName = plan.regionName();

         if (regionName == null || regionName.isBlank()
                 || regionName.equals("미설정")) {
             regionName = text.path("regionUnset").asText();
         }

         drawPersonalMixedFitText(
        		    content, demoFont, japaneseFont,
        		    15, 10, 55, 149, 240, regionName, navy
        		);

         drawText(content, font, 10,
             310, 126, text.path("start").asText(), gray);

         String startLabel = plan.demo()
             ? plan.startLabel()
             : text.path("selectedStart").asText();

         drawGuideFitText(content, demoFont, 15, 10,
             310, 149, 230, startLabel, navy);

         // 3. 목적지 및 거리
         drawText(content, font, 15,
             42, 187, text.path("shelter").asText(), navy);

         drawBox(content, 42, 198, width, 48, light);

         drawGuideFitText(content, shelterFont, 14, 8,
             55, 215, 350, plan.shelterName(), black);

         drawGuideParagraph(content, shelterFont,
             55, 229, 350, plan.shelterAddress(),
             gray, 9, 7.5f, 10, 2);

         drawGuideFitText(content, bold, 22, 12,
             420, 221, 125, distance + " m", navy);

         drawGuideFitText(content, font, 9, 7,
             420, 236, 125,
             text.path("distance").asText(), gray);

         // 4. 지도 범례
         drawBox(content, 42, 255, 8, 8, "#236ECD");

         drawText(content, font, 10,
             56, 263, text.path("start").asText(), black);

         drawBox(content, 150, 255, 8, 8, red);

         drawText(content, font, 10,
             164, 263, text.path("destination").asText(), black);

         // 5. 지도 이미지
         PDImageXObject mapImage =
             LosslessFactory.createFromImage(document, map);

         float mapHeight =
             width * map.getHeight() / map.getWidth();

         content.drawImage(
             mapImage, margin,
             pageHeight - 273 - mapHeight,
             width, mapHeight
         );

         // 6. 구글 지도 길찾기
         drawBox(content, 42, 552, width, 29, navy);

         drawGuideFitText(content, font, 12, 9,
             56, 571, 480,
             text.path("directions").asText(), white);

         addGuideLink(page, 42, 552, width, 29, directionsUrl);

         // 7. 긴급 연락처
         drawText(content, font, 15,
             42, 602, text.path("emergency").asText(), navy);

         drawBox(content, 42, 612, 250, 42, "#FAEEEE");
         drawBox(content, 303, 612, 250, 42, light);

         drawText(content, bold, 23, 55, 640, "119", red);
         drawText(content, bold, 23, 316, 640, "110", navy);

         drawGuideFitText(content, font, 12, 9,
             120, 638, 160,
             text.path("fireAmbulance").asText(), black);

         drawText(content, font, 12,
             382, 638, text.path("police").asText(), black);

         drawBox(content, 42, 662, width, 26, light);

         drawGuideFitText(content, font, 11, 8,
             55, 679, 340,
             text.path("visitorSupport").asText(), black);

         drawText(content, bold, 13,
             405, 680, "050-3816-2787", navy);

         // 8. 긴급 의사소통
         drawText(content, font, 15,
             42, 710, text.path("communication").asText(), navy);

         for (int i = 0; i < phrases.size(); i++) {

             float y = 730 + i * 20;

             drawGuideFitText(content, font, 11, 8,
                 48, y, 235, phrases.get(i).asText(), black);

             if (!language.equals("ja")) {
                 drawGuideFitText(content, japaneseFont, 12, 9,
                     295, y, 250, japanese.get(i).asText(), navy);
             }
         }

         // 9. 하단 안내 및 생성 날짜
         drawBox(content, 42, 782, width, 30, light);

         drawGuideFitText(content, font, 9, 7,
             50, 793, 495, text.path("notice1").asText(), gray);

         drawGuideFitText(content, font, 9, 7,
             50, 805, 495, text.path("notice2").asText(), gray);

         drawText(content, font, 9,
             42, 829, text.path("source").asText(), navy);

         addGuideLink(page, 42, 819, 170, 14,
             "https://www.japan.travel/ko/plan/hotline/");

         drawText(content, bold, 9,
             350, 829,
             LocalDate.now() + "  |  J-Safe.  01 / 01", gray);
     }

     document.save(output);
     return output.toByteArray();
 }
}

}
 
