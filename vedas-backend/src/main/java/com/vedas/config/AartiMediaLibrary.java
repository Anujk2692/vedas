package com.vedas.config;

import com.vedas.model.AartiRecording;

import java.util.List;

/**
 * 100% copyright-free sacred audio accompaniment for Aartis (built-in synthesized Om/Bell/Tanpura).
 * Full Sanskrit/Hindi lyrics are stored directly in AartiCatalog and spoken via device TTS.
 */
public final class AartiMediaLibrary {

    private AartiMediaLibrary() {}

    public static String pdfUrl() {
        return "";
    }

    public static String thumbnailUrl(int order) {
        return "/logo.png";
    }

    public static List<AartiRecording> recordingsFor(String slug) {
        String key = slug != null ? slug.toLowerCase() : "aarti";
        return List.of(
                new AartiRecording(key + "-bell-nada", "AUDIO", "Temple Bell & Om Nada Accompaniment",
                        "Sanatan Gyan Sacred Synth", "136.1 Hz Om + Temple Bell (Copyright-Free)",
                        "/api/seva/audio/temple-bell-shankh.wav", 8),
                new AartiRecording(key + "-tanpura", "AUDIO", "Evening Aarti Tanpura & Manjira",
                        "Sanatan Gyan Sacred Synth", "Tanpura + Manjira Drone (Copyright-Free)",
                        "/api/seva/audio/ganga-aarti-sound.wav", 8)
        );
    }

    public static String primaryAudioUrl(String slug) {
        return "/api/seva/audio/temple-bell-shankh.wav";
    }

    public static String primaryVideoUrl(String slug) {
        return "";
    }

    public static String primaryReciter(String slug) {
        return "Sanatan Gyan Sacred Audio + Built-in TTS";
    }

    public static int primaryAudioDuration(String slug) {
        return 8;
    }

    public static int primaryVideoDuration() {
        return 0;
    }
}
