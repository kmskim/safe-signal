package com.safesignal.domain;

public record DrillRequest(String type, String regionCode, int level, String message, boolean sendAll) {}