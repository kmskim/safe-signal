package com.safesignal.domain;

public record PersonalPlanDTO(
    String regionName,
    String startLabel,
    String shelterName,
    String shelterAddress,
    double startLat,
    double startLng,
    double targetLat,
    double targetLng,
    boolean demo
) {}