package com.safesignal.service;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import java.time.Duration;

import javax.imageio.ImageIO;

import org.springframework.stereotype.Service;

import java.awt.Graphics2D;
import java.awt.Color;
import java.awt.Font;

import java.awt.RenderingHints;
import java.awt.geom.Point2D;

@Service
public class MapImageService {

    // 일본 국토지리원 지도 이미지 주소
    private static final String TILE_URL =
        "https://cyberjapandata.gsi.go.jp/xyz/pale/";

    // 외부 서버 연결 객체
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();


    // 지도 타일 이미지 불러오기
    public BufferedImage loadTile(
            int zoom,
            int x,
            int y
    ) throws IOException {

        // 지도 범위 검증
        if (zoom < 5 || zoom > 18) {
            throw new IOException("지원하지 않는 지도 확대 수준입니다.");
        }

        int tileCount = 1 << zoom;

        if (x < 0 || y < 0
                || x >= tileCount || y >= tileCount) {
            throw new IOException("잘못된 지도 좌표입니다.");
        }

        // 지도 이미지 요청 주소 생성
        String url = TILE_URL
                + zoom + "/"
                + x + "/"
                + y + ".png";

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(8))
                .header("User-Agent", "J-Safe-Education/1.0")
                .GET()
                .build();

        try {

            // 지도 이미지 요청
            HttpResponse<byte[]> response = client.send(
                request,
                HttpResponse.BodyHandlers.ofByteArray()
            );

            // 응답 상태 확인
            if (response.statusCode() != 200) {
                throw new IOException(
                    "지도 요청 실패: " + response.statusCode()
                );
            }

            // 이미지 데이터 변환
            BufferedImage image = ImageIO.read(
                new ByteArrayInputStream(response.body())
            );

            if (image == null) {
                throw new IOException(
                    "지도 이미지 변환 실패"
                );
            }

            return image;

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IOException(
                "지도 이미지 요청 중단", e
            );
        }
    }
 // 여러 지도 타일을 하나의 이미지로 합치기
    public BufferedImage createTileMosaic(
            int zoom,
            int startX,
            int startY,
            int columns,
            int rows
    ) throws IOException {

        final int tileSize = 256;

        // 한 번에 불러오는 타일 개수 제한
        if (columns < 1 || columns > 4
                || rows < 1 || rows > 4) {

            throw new IOException("잘못된 지도 이미지 크기입니다.");
        }

        // 합쳐질 지도 이미지 생성
        BufferedImage map = new BufferedImage(
                columns * tileSize,
                rows * tileSize,
                BufferedImage.TYPE_INT_RGB
        );

        // 이미지에 그림을 그리는 객체
        Graphics2D graphics = map.createGraphics();

        try {

            // 가로, 세로 방향으로 지도 타일 불러오기
            for (int row = 0; row < rows; row++) {

                for (int col = 0; col < columns; col++) {

                    BufferedImage tile = loadTile(
                        zoom,
                        startX + col,
                        startY + row
                    );

                    // 지정된 위치에 지도 타일 그리기
                    graphics.drawImage(
                        tile,
                        col * tileSize,
                        row * tileSize,
                        tileSize,
                        tileSize,
                        null
                    );
                }
            }

        } finally {

            graphics.dispose();

        }

        return map;
    }


    // 지도 출처 표시
    public void addMapAttribution(BufferedImage map) {

        Graphics2D graphics = map.createGraphics();

        try {

            graphics.setColor(new Color(255, 255, 255, 230));

            graphics.fillRect(
                0,
                map.getHeight() - 24,
                map.getWidth(),
                24
            );

            graphics.setColor(Color.DARK_GRAY);

            graphics.setFont(
                new Font("SansSerif", Font.PLAIN, 11)
            );

            graphics.drawString(
                "Source: GSI Japan | maps.gsi.go.jp/development/ichiran.html",
                8,
                map.getHeight() - 8
            );

        } finally {

            graphics.dispose();

        }
    }
 // 위도·경도를 지도 픽셀 좌표로 변환
    private Point2D.Double toWorldPixel(
            double latitude,
            double longitude,
            int zoom
    ) {

        double worldSize = 256.0 * (1 << zoom);

        double sinLat = Math.sin(
            Math.toRadians(latitude)
        );

        double x =
            (longitude + 180.0) / 360.0 * worldSize;

        double y =
            (0.5 - Math.log(
                (1 + sinLat) / (1 - sinLat)
            ) / (4 * Math.PI)) * worldSize;

        return new Point2D.Double(x, y);
    }


    // 위도·경도 유효성 확인
    private boolean isValidCoordinate(
            double latitude,
            double longitude
    ) {

        return Double.isFinite(latitude)
                && Double.isFinite(longitude)
                && latitude >= -85.0
                && latitude <= 85.0
                && longitude >= -180.0
                && longitude < 180.0;
    }


    // 지도에 위치 표시
    private void drawMapMarker(
            Graphics2D graphics,
            int x,
            int y,
            Color color,
            int radius
    ) {

        // 흰색 테두리
        graphics.setColor(Color.WHITE);

        graphics.fillOval(
            x - radius - 2,
            y - radius - 2,
            (radius + 2) * 2,
            (radius + 2) * 2
        );

        // 위치 원
        graphics.setColor(color);

        graphics.fillOval(
            x - radius,
            y - radius,
            radius * 2,
            radius * 2
        );
    }


    // 출발지와 목적지를 포함하는 지도 생성
    public BufferedImage createLocationMap(
            double startLat,
            double startLng,
            double targetLat,
            double targetLng
    ) throws IOException {

        // 잘못된 위치 데이터 방지
        if (!isValidCoordinate(startLat, startLng)
                || !isValidCoordinate(targetLat, targetLng)) {

            throw new IOException("잘못된 위치 정보입니다.");
        }

        // PDF에 들어갈 지도 크기
        final int width = 720;
        final int height = 380;

        final int tileSize = 256;
        final int padding = 65;
        final int attributionHeight = 24;

        // 두 위치가 모두 보이는 확대 수준 찾기
        for (int zoom = 18; zoom >= 5; zoom--) {

            Point2D.Double start =
                toWorldPixel(startLat, startLng, zoom);

            Point2D.Double target =
                toWorldPixel(targetLat, targetLng, zoom);

            double distanceX = Math.abs(start.x - target.x);
            double distanceY = Math.abs(start.y - target.y);

            // 두 위치가 지도 안에 들어오는지 확인
            if (distanceX > width - padding * 2
                    || distanceY > height
                        - attributionHeight - padding * 2) {

                continue;
            }

            // 두 위치의 중심점 계산
            double centerX = (start.x + target.x) / 2;
            double centerY = (start.y + target.y) / 2;

            // 출력할 지도 영역 계산
            int left = (int) Math.floor(
                centerX - width / 2.0
            );

            int top = (int) Math.floor(
                centerY - (height - attributionHeight) / 2.0
            );

            // 첫 번째 타일 위치
            int firstTileX = Math.floorDiv(left, tileSize);
            int firstTileY = Math.floorDiv(top, tileSize);

            // 마지막 타일 위치
            int lastTileX = Math.floorDiv(
                left + width - 1, tileSize
            );

            int lastTileY = Math.floorDiv(
                top + height - 1, tileSize
            );

            // 필요한 타일 개수
            int columns = lastTileX - firstTileX + 1;
            int rows = lastTileY - firstTileY + 1;

            // 필요한 지도 타일 합치기
            BufferedImage mosaic = createTileMosaic(
                zoom,
                firstTileX,
                firstTileY,
                columns,
                rows
            );

            // 합쳐진 지도에서 필요한 영역만 잘라내기
            int cropX = left - firstTileX * tileSize;
            int cropY = top - firstTileY * tileSize;

            BufferedImage map = mosaic.getSubimage(
                cropX,
                cropY,
                width,
                height
            );

            Graphics2D graphics = map.createGraphics();

            try {

                graphics.setRenderingHint(
                    RenderingHints.KEY_ANTIALIASING,
                    RenderingHints.VALUE_ANTIALIAS_ON
                );

                // 목적지 표시: 빨간색
                drawMapMarker(
                    graphics,
                    (int) Math.round(target.x - left),
                    (int) Math.round(target.y - top),
                    new Color(180, 42, 52),
                    13
                );

                // 출발지 표시: 파란색
                drawMapMarker(
                    graphics,
                    (int) Math.round(start.x - left),
                    (int) Math.round(start.y - top),
                    new Color(35, 110, 205),
                    8
                );

            } finally {

                graphics.dispose();

            }

            // 지도 출처 표시
            addMapAttribution(map);

            return map;
        }

        throw new IOException(
            "두 위치를 포함하는 지도를 생성할 수 없습니다."
        );
    }
 // 두 위치 사이의 직선거리 계산 (단위: m)
    public double calculateDistance(
            double startLat, double startLng,
            double targetLat, double targetLng) {

        if (!isValidCoordinate(startLat, startLng)
                || !isValidCoordinate(targetLat, targetLng)) {
            throw new IllegalArgumentException("잘못된 좌표입니다.");
        }

        double radius = 6371000;

        double latDiff = Math.toRadians(targetLat - startLat);
        double lngDiff = Math.toRadians(targetLng - startLng);

        double a = Math.pow(Math.sin(latDiff / 2), 2)
                + Math.cos(Math.toRadians(startLat))
                * Math.cos(Math.toRadians(targetLat))
                * Math.pow(Math.sin(lngDiff / 2), 2);

        a = Math.max(0, Math.min(1, a));

        double c = 2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

        return radius * c;
    }

    // 구글 지도 도보 길찾기 링크 생성
    public String createDirectionsUrl(
            double targetLat, double targetLng) {

        if (!isValidCoordinate(targetLat, targetLng)) {
            throw new IllegalArgumentException("잘못된 좌표입니다.");
        }

        return "https://www.google.com/maps/dir/?api=1"
                + "&destination=" + targetLat + "%2C" + targetLng
                + "&travelmode=walking";
    }
}