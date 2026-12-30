package com.safesignal.controller;

import java.io.IOException;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.awt.image.BufferedImage;
import java.io.InputStream;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.multipart.MultipartFile;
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
    
 // 개인 맞춤 PDF 테스트
    @GetMapping("/api/pdf/personal-preview")
    public ResponseEntity<byte[]> downloadPersonalPreview()
            throws IOException {

        byte[] pdf = pdfService.createPersonalDemoPdf();

        return ResponseEntity.ok()
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "inline; filename=\"J-Safe-Personal-Plan.pdf\""
            )
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
 // Bright 지도 이미지로 개인 맞춤 PDF 생성
    @PostMapping(
        value = "/api/pdf/personal-preview-bright",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<byte[]> downloadBrightPdf(
            @RequestParam("map") MultipartFile mapFile)
            throws IOException {

        // 테스트용 이미지 크기 제한
        if (mapFile.isEmpty()
                || mapFile.getSize() > 1024 * 1024) {

            return ResponseEntity.badRequest().build();
        }

        BufferedImage map;

        try (InputStream stream = mapFile.getInputStream();
             ImageInputStream input =
                     ImageIO.createImageInputStream(stream)) {

            if (input == null) {
                return ResponseEntity.badRequest().build();
            }

            var readers = ImageIO.getImageReaders(input);

            if (!readers.hasNext()) {
                return ResponseEntity.badRequest().build();
            }

            ImageReader reader = readers.next();

            try {

                reader.setInput(input);

                // PNG 및 테스트 이미지 해상도 검증
                if (!reader.getFormatName().equalsIgnoreCase("JPEG")
                        || reader.getWidth(0) != 1440
                        || reader.getHeight(0) != 760) {

                    return ResponseEntity.badRequest().build();
                }

                map = reader.read(0);

            } finally {
                reader.dispose();
            }
        }

        byte[] pdf = pdfService.createPersonalDemoPdf(map);

        return ResponseEntity.ok()
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"J-Safe-Personal-Plan.pdf\""
            )
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
}