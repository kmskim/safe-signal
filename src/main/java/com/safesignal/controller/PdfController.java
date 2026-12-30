package com.safesignal.controller;

import java.io.IOException;
import java.io.InputStream;
import java.awt.image.BufferedImage;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.safesignal.domain.PersonalPlanDTO;
import com.safesignal.service.PdfService;
import com.safesignal.service.PersonalPlanService;

@RestController
public class PdfController {

    private final PdfService pdfService;
    private final PersonalPlanService personalPlanService;

    public PdfController(
            PdfService pdfService,
            PersonalPlanService personalPlanService) {

        this.pdfService = pdfService;
        this.personalPlanService = personalPlanService;
    }

    // 1. 기존 테스트 PDF
    @GetMapping("/api/pdf/demo")
    public ResponseEntity<byte[]> downloadDemo(
            @RequestParam(name = "language", defaultValue = "ko")
            String language) throws IOException {

        byte[] pdf = pdfService.createDemoPdf(language);

        return download(pdf, "J-Safe-Guide.pdf");
    }

    // 2. 공통 재난 행동요령 PDF
    @GetMapping("/api/pdf/guide")
    public ResponseEntity<byte[]> downloadGuide(
            @RequestParam(name = "language", defaultValue = "ko")
            String language) throws IOException {

        language = switch (language) {
            case "ko", "ja", "en", "zh" -> language;
            default -> "ko";
        };

        byte[] pdf = pdfService.createGuidePdf(language);

        return download(
            pdf, "J-Safe-Disaster-" + language + ".pdf"
        );
    }

    // 3. 기존 개인 맞춤 PDF 테스트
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

    // 4. 기존 Bright 지도 테스트
    @PostMapping(
        value = "/api/pdf/personal-preview-bright",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<byte[]> downloadBrightPdf(
            @RequestParam("map") MultipartFile mapFile)
            throws IOException {

        BufferedImage map = readMapImage(mapFile);

        if (map == null) {
            return ResponseEntity.badRequest().build();
        }

        byte[] pdf = pdfService.createPersonalDemoPdf(map);

        return download(pdf, "J-Safe-Personal-Plan.pdf");
    }

 // 5. 실제 개인 맞춤 대피 계획 데이터 조회
    @PostMapping(
        value = "/api/pdf/personal-plan",
        consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE
    )
    public ResponseEntity<PersonalPlanDTO> getPersonalPlan(
            @RequestParam("shelterId") long shelterId,
            @RequestParam("startLat") double startLat,
            @RequestParam("startLng") double startLng,
            @RequestParam(name = "language", required = false)
            String language,
            HttpSession session) {

        language = personalPlanService.resolveLanguage(
            session, language
        );

        PersonalPlanDTO plan = personalPlanService.createPlan(
            session, shelterId, startLat, startLng, language
        );

        return ResponseEntity.ok()
            .cacheControl(CacheControl.noStore())
            .body(plan);
    }

    // 6. 실제 개인 맞춤 PDF 다운로드
    @PostMapping(
        value = "/api/pdf/personal",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<byte[]> downloadPersonalPdf(
            @RequestParam("shelterId") long shelterId,
            @RequestParam("startLat") double startLat,
            @RequestParam("startLng") double startLng,
            @RequestParam("map") MultipartFile mapFile,
            @RequestParam(name = "language", required = false)
            String language,
            HttpSession session) throws IOException {

        language = personalPlanService.resolveLanguage(
            session, language
        );

        PersonalPlanDTO plan = personalPlanService.createPlan(
            session, shelterId, startLat, startLng, language
        );

        BufferedImage map = readMapImage(mapFile);

        if (map == null) {
            return ResponseEntity.badRequest().build();
        }

        byte[] pdf = pdfService.createPersonalPdf(
            map, plan, language
        );

        return download(
            pdf, "J-Safe-Personal-Plan-" + language + ".pdf"
        );
    }

    // 7. 지도 이미지 검증 및 읽기
    private BufferedImage readMapImage(MultipartFile mapFile)
            throws IOException {

        if (mapFile.isEmpty()
                || mapFile.getSize() > 1024 * 1024) {
            return null;
        }

        try (
            InputStream stream = mapFile.getInputStream();
            ImageInputStream input =
                ImageIO.createImageInputStream(stream)
        ) {
            if (input == null) {
                return null;
            }

            var readers = ImageIO.getImageReaders(input);

            if (!readers.hasNext()) {
                return null;
            }

            ImageReader reader = readers.next();

            try {
                reader.setInput(input);

                if (!reader.getFormatName().equalsIgnoreCase("JPEG")
                        || reader.getWidth(0) != 1440
                        || reader.getHeight(0) != 760) {
                    return null;
                }

                return reader.read(0);

            } finally {
                reader.dispose();
            }
        }
    }

    // 8. PDF 다운로드 공통 처리
    private ResponseEntity<byte[]> download(
            byte[] pdf, String filename) {

        return ResponseEntity.ok()
            .header(
                HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"" + filename + "\""
            )
            .cacheControl(CacheControl.noStore())
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }
}