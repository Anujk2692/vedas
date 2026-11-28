package com.vedas.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class PlaceSearchService {

    public record PlaceResult(
            String name,
            String displayName,
            double latitude,
            double longitude,
            double timezoneOffset
    ) {}

    private static final List<PlaceResult> CITIES = List.of(
            new PlaceResult("New Delhi", "New Delhi, Delhi, India", 28.6139, 77.2090, 5.5),
            new PlaceResult("Delhi", "Delhi, India", 28.7041, 77.1025, 5.5),
            new PlaceResult("Mumbai", "Mumbai, Maharashtra, India", 19.0760, 72.8777, 5.5),
            new PlaceResult("Bengaluru", "Bengaluru, Karnataka, India", 12.9716, 77.5946, 5.5),
            new PlaceResult("Hyderabad", "Hyderabad, Telangana, India", 17.3850, 78.4867, 5.5),
            new PlaceResult("Chennai", "Chennai, Tamil Nadu, India", 13.0827, 80.2707, 5.5),
            new PlaceResult("Kolkata", "Kolkata, West Bengal, India", 22.5726, 88.3639, 5.5),
            new PlaceResult("Pune", "Pune, Maharashtra, India", 18.5204, 73.8567, 5.5),
            new PlaceResult("Ahmedabad", "Ahmedabad, Gujarat, India", 23.0225, 72.5714, 5.5),
            new PlaceResult("Jaipur", "Jaipur, Rajasthan, India", 26.9124, 75.7873, 5.5),
            new PlaceResult("Lucknow", "Lucknow, Uttar Pradesh, India", 26.8467, 80.9462, 5.5),
            new PlaceResult("Varanasi", "Varanasi, Uttar Pradesh, India", 25.3176, 82.9739, 5.5),
            new PlaceResult("Ayodhya", "Ayodhya, Uttar Pradesh, India", 26.7922, 82.1998, 5.5),
            new PlaceResult("Prayagraj", "Prayagraj, Uttar Pradesh, India", 25.4358, 81.8463, 5.5),
            new PlaceResult("Mathura", "Mathura, Uttar Pradesh, India", 27.4924, 77.6737, 5.5),
            new PlaceResult("Vrindavan", "Vrindavan, Uttar Pradesh, India", 27.5806, 77.7006, 5.5),
            new PlaceResult("Kanpur", "Kanpur, Uttar Pradesh, India", 26.4499, 80.3319, 5.5),
            new PlaceResult("Agra", "Agra, Uttar Pradesh, India", 27.1767, 78.0081, 5.5),
            new PlaceResult("Noida", "Noida, Uttar Pradesh, India", 28.5355, 77.3910, 5.5),
            new PlaceResult("Gurugram", "Gurugram, Haryana, India", 28.4595, 77.0266, 5.5),
            new PlaceResult("Chandigarh", "Chandigarh, India", 30.7333, 76.7794, 5.5),
            new PlaceResult("Haridwar", "Haridwar, Uttarakhand, India", 29.9457, 78.1642, 5.5),
            new PlaceResult("Rishikesh", "Rishikesh, Uttarakhand, India", 30.0869, 78.2676, 5.5),
            new PlaceResult("Dehradun", "Dehradun, Uttarakhand, India", 30.3165, 78.0322, 5.5),
            new PlaceResult("Ujjain", "Ujjain, Madhya Pradesh, India", 23.1765, 75.7885, 5.5),
            new PlaceResult("Bhopal", "Bhopal, Madhya Pradesh, India", 23.2599, 77.4126, 5.5),
            new PlaceResult("Indore", "Indore, Madhya Pradesh, India", 22.7196, 75.8577, 5.5),
            new PlaceResult("Patna", "Patna, Bihar, India", 25.5941, 85.1376, 5.5),
            new PlaceResult("Ranchi", "Ranchi, Jharkhand, India", 23.3441, 85.3096, 5.5),
            new PlaceResult("Bhubaneswar", "Bhubaneswar, Odisha, India", 20.2961, 85.8245, 5.5),
            new PlaceResult("Puri", "Puri, Odisha, India", 19.8135, 85.8312, 5.5),
            new PlaceResult("Surat", "Surat, Gujarat, India", 21.1702, 72.8311, 5.5),
            new PlaceResult("Nagpur", "Nagpur, Maharashtra, India", 21.1458, 79.0882, 5.5),
            new PlaceResult("Nashik", "Nashik, Maharashtra, India", 19.9975, 73.7898, 5.5),
            new PlaceResult("Tirupati", "Tirupati, Andhra Pradesh, India", 13.6288, 79.4192, 5.5),
            new PlaceResult("Kochi", "Kochi, Kerala, India", 9.9312, 76.2673, 5.5),
            new PlaceResult("Madurai", "Madurai, Tamil Nadu, India", 9.9252, 78.1198, 5.5),
            new PlaceResult("Guwahati", "Guwahati, Assam, India", 26.1445, 91.7362, 5.5),
            new PlaceResult("Jammu", "Jammu, J&K, India", 32.7266, 74.8570, 5.5),
            new PlaceResult("Shimla", "Shimla, Himachal Pradesh, India", 31.1048, 77.1734, 5.5),
            new PlaceResult("Kathmandu", "Kathmandu, Nepal", 27.7172, 85.3240, 5.75),
            new PlaceResult("London", "London, United Kingdom", 51.5072, -0.1276, 0.0),
            new PlaceResult("New York", "New York, USA", 40.7128, -74.0060, -5.0),
            new PlaceResult("Toronto", "Toronto, Canada", 43.6532, -79.3832, -5.0),
            new PlaceResult("Dubai", "Dubai, UAE", 25.2048, 55.2708, 4.0),
            new PlaceResult("Singapore", "Singapore", 1.3521, 103.8198, 8.0),
            new PlaceResult("Sydney", "Sydney, Australia", -33.8688, 151.2093, 10.0)
    );

    private final ObjectMapper objectMapper;

    public PlaceSearchService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public List<PlaceResult> search(String rawQuery) {
        String q = rawQuery != null ? rawQuery.trim().toLowerCase(Locale.ROOT) : "";
        if (q.isBlank()) {
            return CITIES.subList(0, Math.min(10, CITIES.size()));
        }
        List<PlaceResult> localMatches = CITIES.stream()
                .filter(c -> c.name().toLowerCase(Locale.ROOT).contains(q)
                        || c.displayName().toLowerCase(Locale.ROOT).contains(q))
                .limit(8)
                .toList();
        if (!localMatches.isEmpty() || q.length() < 3) {
            return localMatches;
        }

        // Fallback to OpenStreetMap Nominatim for smaller towns/villages
        try {
            String encoded = URLEncoder.encode(rawQuery.trim(), StandardCharsets.UTF_8);
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://nominatim.openstreetmap.org/search?format=json&limit=5&q=" + encoded))
                    .timeout(Duration.ofSeconds(4))
                    .header("User-Agent", "SanatanGyanApp/1.0")
                    .GET()
                    .build();
            HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                JsonNode arr = objectMapper.readTree(res.body());
                List<PlaceResult> remote = new ArrayList<>();
                for (JsonNode n : arr) {
                    String disp = n.path("display_name").asText("");
                    String shortName = disp.contains(",") ? disp.substring(0, disp.indexOf(',')) : disp;
                    double lat = Double.parseDouble(n.path("lat").asText("28.6139"));
                    double lon = Double.parseDouble(n.path("lon").asText("77.2090"));
                    double tz = Math.round((lon / 15.0) * 2.0) / 2.0;
                    remote.add(new PlaceResult(shortName, disp, lat, lon, disp.contains("India") ? 5.5 : tz));
                }
                return remote;
            }
        } catch (Exception ignored) {}

        return localMatches;
    }
}
