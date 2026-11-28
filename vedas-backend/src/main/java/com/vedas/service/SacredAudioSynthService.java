package com.vedas.service;

import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * Generates 100% copyright-free, original sacred temple ambience WAV audio
 * (Om / Nada 136.1 Hz drone, Tanpura fifths, Temple Bell & Manjira chimes).
 */
@Service
public class SacredAudioSynthService {

    private static final int SAMPLE_RATE = 22050;
    private static final int DURATION_SECONDS = 8;

    public byte[] synthesizeWav(String rawTrackId) {
        String id = rawTrackId != null ? rawTrackId.toLowerCase() : "om";
        int totalSamples = SAMPLE_RATE * DURATION_SECONDS;
        byte[] pcm = new byte[totalSamples * 2];

        double baseFreq = id.contains("rudra") ? 108.0 : id.contains("ganga") ? 144.0 : 136.1;
        boolean withBell = id.contains("bell") || id.contains("shankh") || id.contains("hanuman");
        boolean withManjira = id.contains("ganga") || id.contains("aarti");

        for (int i = 0; i < totalSamples; i++) {
            double t = (double) i / SAMPLE_RATE;

            // Smooth fade-in and fade-out for seamless looping
            double env = 1.0;
            if (t < 0.25) env = t / 0.25;
            else if (t > DURATION_SECONDS - 0.25) env = (DURATION_SECONDS - t) / 0.25;

            // Warm Om / Tanpura harmonic drone (fundamental + fifth + octave)
            double drone = 0.42 * Math.sin(2.0 * Math.PI * baseFreq * t)
                    + 0.24 * Math.sin(2.0 * Math.PI * (baseFreq * 1.5) * t)
                    + 0.16 * Math.sin(2.0 * Math.PI * (baseFreq * 2.0) * t);

            // Subtle temple bell strike every 4 seconds
            double bell = 0.0;
            if (withBell) {
                double localT = t % 4.0;
                double decay = Math.exp(-2.2 * localT);
                bell = 0.28 * decay * (Math.sin(2.0 * Math.PI * 528.0 * t) + 0.5 * Math.sin(2.0 * Math.PI * 1056.0 * t));
            }

            // Gentle rhythmic manjira chime every 2 seconds
            double manjira = 0.0;
            if (withManjira) {
                double localT = t % 2.0;
                double decay = Math.exp(-6.0 * localT);
                manjira = 0.16 * decay * Math.sin(2.0 * Math.PI * 1760.0 * t);
            }

            double mixed = Math.max(-0.95, Math.min(0.95, env * (drone + bell + manjira) * 0.55));
            short sample = (short) (mixed * Short.MAX_VALUE);
            pcm[i * 2] = (byte) (sample & 0xff);
            pcm[i * 2 + 1] = (byte) ((sample >> 8) & 0xff);
        }

        return wrapWavHeader(pcm);
    }

    private static byte[] wrapWavHeader(byte[] pcm) {
        ByteArrayOutputStream out = new ByteArrayOutputStream(44 + pcm.length);
        ByteBuffer header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        header.put(new byte[]{'R', 'I', 'F', 'F'});
        header.putInt(36 + pcm.length);
        header.put(new byte[]{'W', 'A', 'V', 'E'});
        header.put(new byte[]{'f', 'm', 't', ' '});
        header.putInt(16); // PCM chunk size
        header.putShort((short) 1); // PCM format
        header.putShort((short) 1); // Mono
        header.putInt(SAMPLE_RATE);
        header.putInt(SAMPLE_RATE * 2); // Byte rate
        header.putShort((short) 2); // Block align
        header.putShort((short) 16); // Bits per sample
        header.put(new byte[]{'d', 'a', 't', 'a'});
        header.putInt(pcm.length);
        out.writeBytes(header.array());
        out.writeBytes(pcm);
        return out.toByteArray();
    }
}
