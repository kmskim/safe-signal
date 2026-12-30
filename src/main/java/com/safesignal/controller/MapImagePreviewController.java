package com.safesignal.controller;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

import javax.imageio.ImageIO;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.safesignal.service.MapImageService;

@RestController
public class MapImagePreviewController {

    private final MapImageService mapImageService;

    public MapImagePreviewController(
            MapImageService mapImageService) {

        this.mapImageService = mapImageService;

    }

    // 지도 이미지 출력 테스트
    @GetMapping("/api/pdf/map-preview")
    public ResponseEntity<byte[]> previewMap()
            throws IOException {

        // 도쿄역 주변 지도 타일 불러오기
    	BufferedImage image =
    		    mapImageService.createLocationMap(
    		        35.681236,
    		        139.767125,

    		        35.684500,
    		        139.759500
    		    );

        // 이미지를 바이트 배열로 변환
        try (ByteArrayOutputStream output =
                new ByteArrayOutputStream()) {

            ImageIO.write(image, "png", output);

            return ResponseEntity.ok()
                    .contentType(MediaType.IMAGE_PNG)
                    .body(output.toByteArray());

        }
    }
    @GetMapping("/api/pdf/map-info-preview")
    public Map<String, Object> previewMapInfo() {

        double distance = mapImageService.calculateDistance(
            35.681236, 139.767125,
            35.684500, 139.759500
        );

        String url = mapImageService.createDirectionsUrl(
            35.684500, 139.759500
        );

        return Map.of(
            "distanceMeters", Math.round(distance),
            "directionsUrl", url
        );
    }
}