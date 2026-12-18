package com.safesignal.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Service;

@Service
public class PdfService {

    // 테스트 PDF 생성
    public byte[] createDemoPdf() throws IOException {

        try (
            PDDocument document = new PDDocument();
            ByteArrayOutputStream output =
                    new ByteArrayOutputStream()
        ) {

            // A4 페이지 생성
            PDPage page = new PDPage(PDRectangle.A4);

            document.addPage(page);

            try (PDPageContentStream content =
                    new PDPageContentStream(document, page)) {

                // 제목 출력
                content.beginText();

                content.setFont(
                    new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA_BOLD
                    ),
                    28
                );

                content.newLineAtOffset(50, 770);

                content.showText("J-Safe");

                content.endText();


                // 본문 출력
                content.beginText();

                content.setFont(
                    new PDType1Font(
                        Standard14Fonts.FontName.HELVETICA
                    ),
                    14
                );

                content.newLineAtOffset(50, 710);

                content.showText("Personal Safety Guide - DEMO");

                content.newLineAtOffset(0, -30);

                content.showText(
                    "Created: " + LocalDate.now()
                );

                content.newLineAtOffset(0, -40);

                content.showText("1. Saved Shelters");

                content.newLineAtOffset(0, -30);

                content.showText("2. Disaster Safety Guidelines");

                content.newLineAtOffset(0, -30);

                content.showText("3. Emergency Communication");

                content.newLineAtOffset(0, -30);

                content.showText("4. Regional Shelter Information");

                content.newLineAtOffset(0, -40);

                content.showText("Test document - not for emergency use.");

                content.endText();

            }

            document.save(output);

            return output.toByteArray();

        }

    }

}