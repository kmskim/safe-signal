package com.safesignal.controller;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.service.PdfService;

@RestController
public class PdfController {

    private final PdfService pdfService;

    public PdfController(PdfService pdfService) {
        this.pdfService = pdfService;
    }

    @GetMapping("/api/pdf/demo")
    public ResponseEntity<byte[]> downloadDemo(

        @RequestParam(
            name = "language",
            defaultValue = "ko"
        ) String language

    ) throws IOException {

    	System.out.println("PDF 요청 언어: " + language);
        byte[] pdf = pdfService.createDemoPdf(language);

        return ResponseEntity.ok()

            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"J-Safe-Guide.pdf\""
            )

            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);

    }
 // 언어별 공통 재난 행동요령 PDF 다운로드
    @GetMapping("/api/pdf/guide")
    public ResponseEntity<byte[]> downloadGuide(
            @RequestParam(
                name = "language",
                defaultValue = "ko"
            ) String language) throws IOException {

        language = switch (language) {
            case "ko", "ja", "en", "zh" -> language;
            default -> "ko";
        };

        byte[] pdf = pdfService.createGuidePdf(language);

        return ResponseEntity.ok()
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"J-Safe-Disaster-"
                    + language + ".pdf\""
            )
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
}