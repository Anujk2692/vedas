package com.vedas.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vedas.model.UserAccount;
import com.vedas.repository.UserAccountRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

@Service
public class AuthService {

    public record OtpRequestResult(String accountKey, String message, String devOtpPreview, boolean delivered, String channel) {}
    public record AuthSessionResult(
            String accountKey,
            String displayName,
            String sessionToken,
            boolean verified,
            String authProvider,
            String avatarUrl,
            String phone) {}
    public record AuthConfigResult(String googleClientId, String adsenseClientId) {}
    public record GoogleUserInfo(String sub, String email, String name, String picture, String aud) {}

    @FunctionalInterface
    public interface GoogleTokenVerifier {
        GoogleUserInfo verify(String idToken);
    }

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int PBKDF2_ITERATIONS = 310_000;
    private static final int PBKDF2_KEY_BITS = 256;

    private final UserAccountRepository repo;
    private final boolean devTestingEnabled;
    private final String googleClientId;
    private final String adsenseClientId;
    private final ObjectMapper objectMapper;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final OtpDeliveryService otpDeliveryService;

    @Autowired
    public AuthService(
            UserAccountRepository repo,
            @Value("${vedas.subscription.dev-testing-enabled:true}") boolean devTestingEnabled,
            @Value("${vedas.auth.google-client-id:}") String googleClientId,
            @Value("${vedas.adsense.client-id:}") String adsenseClientId,
            ObjectMapper objectMapper,
            OtpDeliveryService otpDeliveryService) {
        this(repo, devTestingEnabled, googleClientId, adsenseClientId, objectMapper, null, otpDeliveryService);
    }

    public AuthService(
            UserAccountRepository repo,
            boolean devTestingEnabled,
            String googleClientId,
            ObjectMapper objectMapper,
            GoogleTokenVerifier customGoogleVerifier) {
        this(repo, devTestingEnabled, googleClientId, "", objectMapper, customGoogleVerifier, null);
    }

    public AuthService(
            UserAccountRepository repo,
            boolean devTestingEnabled,
            String googleClientId,
            String adsenseClientId,
            ObjectMapper objectMapper,
            GoogleTokenVerifier customGoogleVerifier,
            OtpDeliveryService otpDeliveryService) {
        this.repo = repo;
        this.devTestingEnabled = devTestingEnabled;
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
        this.adsenseClientId = adsenseClientId != null ? adsenseClientId.trim() : "";
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
        this.googleTokenVerifier = customGoogleVerifier != null ? customGoogleVerifier : this::verifyGoogleTokenHttp;
        this.otpDeliveryService = otpDeliveryService;
    }

    public AuthConfigResult getConfig() {
        return new AuthConfigResult(googleClientId, adsenseClientId);
    }

    public AuthSessionResult signup(String rawKey, String displayName, String password, String phone) {
        String key = normalizeKey(rawKey);
        if (password == null || password.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters");
        }
        UserAccount existing = repo.findByAccountKeyIgnoreCase(key).orElse(null);
        if (existing != null && existing.getPasswordHash() != null && !existing.getPasswordHash().isBlank()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account already exists — please sign in");
        }

        UserAccount user = existing != null ? existing : new UserAccount();
        user.setAccountKey(key);
        String cleanName = (displayName != null && !displayName.isBlank()) ? displayName.trim() : key;
        user.setDisplayName(cleanName);
        if (phone != null && !phone.isBlank()) {
            user.setPhone(phone.trim());
        }
        user.setPasswordHash(hashPassword(password));
        user.setAuthProvider("LOCAL");
        user.setVerified(true);
        user.setSessionToken(newSessionToken());
        user.setUpdatedAt(Instant.now());
        repo.save(user);
        return toSession(user);
    }

    public AuthSessionResult login(String rawKey, String password) {
        String key = normalizeKey(rawKey);
        if (password == null || password.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password is required");
        }
        UserAccount user = repo.findByAccountKeyIgnoreCase(key)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/phone or password"));

        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            if ("GOOGLE".equalsIgnoreCase(user.getAuthProvider())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This account uses Google Sign-In — please continue with Google");
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/phone or password");
        }
        if (!verifyPassword(password, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email/phone or password");
        }

        user.setVerified(true);
        user.setSessionToken(newSessionToken());
        user.setUpdatedAt(Instant.now());
        repo.save(user);
        return toSession(user);
    }

    public AuthSessionResult googleLogin(String idToken) {
        return googleLogin(idToken, null);
    }

    public AuthSessionResult googleLogin(String idToken, String accessToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google ID token is required");
        }
        GoogleUserInfo info = googleTokenVerifier.verify(idToken.trim());
        if (info == null || info.email() == null || info.email().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token missing email");
        }
        if (!googleClientId.isBlank() && info.aud() != null && !googleClientId.equals(info.aud())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google token audience mismatch");
        }

        String key = normalizeKey(info.email());
        UserAccount user = repo.findByAccountKeyIgnoreCase(key).orElseGet(UserAccount::new);
        user.setAccountKey(key);
        if (info.name() != null && !info.name().isBlank()) {
            user.setDisplayName(info.name().trim());
        } else if (user.getDisplayName() == null || user.getDisplayName().isBlank()) {
            user.setDisplayName(key);
        }
        user.setGoogleId(info.sub());
        if (info.picture() != null && !info.picture().isBlank()) {
            user.setAvatarUrl(info.picture().trim());
        }
        if (accessToken != null && !accessToken.isBlank()) {
            String fetchedPhone = fetchGooglePhoneHttp(accessToken.trim());
            if (fetchedPhone != null && !fetchedPhone.isBlank()) {
                user.setPhone(fetchedPhone);
            }
        }
        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            user.setAuthProvider("GOOGLE");
        }
        user.setVerified(true);
        user.setSessionToken(newSessionToken());
        user.setUpdatedAt(Instant.now());
        repo.save(user);
        return toSession(user);
    }

    public AuthSessionResult updateProfile(String token, String displayName, String phone) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing session token");
        }
        UserAccount user = repo.findBySessionToken(token.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid session token"));
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName.trim());
        }
        if (phone != null && !phone.isBlank()) {
            user.setPhone(phone.trim());
        }
        user.setUpdatedAt(Instant.now());
        repo.save(user);
        return toSession(user);
    }

    public void logout(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        repo.findBySessionToken(token.trim()).ifPresent(user -> {
            user.setSessionToken(null);
            user.setUpdatedAt(Instant.now());
            repo.save(user);
        });
    }

    public OtpRequestResult requestOtp(String rawKey, String displayName) {
        return requestOtp(rawKey, displayName, "auto");
    }

    public OtpRequestResult requestOtp(String rawKey, String displayName, String channel) {
        String key = normalizeKey(rawKey);
        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));

        UserAccount user = repo.findByAccountKeyIgnoreCase(key).orElseGet(UserAccount::new);
        user.setAccountKey(key);
        if (displayName != null && !displayName.isBlank()) {
            user.setDisplayName(displayName.trim());
        }
        if (user.getAuthProvider() == null || user.getAuthProvider().isBlank()) {
            user.setAuthProvider("OTP");
        }
        user.setPendingOtp(otp);
        user.setOtpExpiresAt(Instant.now().plus(10, ChronoUnit.MINUTES));
        user.setUpdatedAt(Instant.now());
        repo.save(user);

        OtpDeliveryService.DeliveryOutcome outcome = otpDeliveryService != null
                ? otpDeliveryService.sendOtp(key, otp, user.getDisplayName(), channel)
                : new OtpDeliveryService.DeliveryOutcome(false, key.contains("@") ? "EMAIL" : "WHATSAPP", "Delivery service unavailable");

        String preview = devTestingEnabled ? otp : null;
        String msg;
        if (outcome.delivered()) {
            msg = outcome.detail();
        } else if (devTestingEnabled) {
            msg = "OTP generated (Dev Testing preview included). " + outcome.detail();
        } else {
            msg = "OTP generated, but external delivery is not configured yet: " + outcome.detail();
        }
        return new OtpRequestResult(key, msg, preview, outcome.delivered(), outcome.channel());
    }

    public AuthSessionResult verifyOtp(String rawKey, String otp) {
        String key = normalizeKey(rawKey);
        if (otp == null || otp.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP is required");
        }
        UserAccount user = repo.findByAccountKeyIgnoreCase(key)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request OTP first"));

        if (user.getOtpExpiresAt() == null || user.getOtpExpiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "OTP expired — please request a new OTP");
        }
        if (!otp.trim().equals(user.getPendingOtp())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid OTP");
        }

        user.setPendingOtp(null);
        user.setOtpExpiresAt(null);
        user.setVerified(true);
        user.setSessionToken(newSessionToken());
        user.setUpdatedAt(Instant.now());
        repo.save(user);

        return toSession(user);
    }

    public AuthSessionResult me(String token) {
        if (token == null || token.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing session token");
        }
        UserAccount user = repo.findBySessionToken(token.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid session token"));
        return toSession(user);
    }

    private GoogleUserInfo verifyGoogleTokenHttp(String idToken) {
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google ID token");
            }
            JsonNode root = objectMapper.readTree(resp.body());
            if (!"true".equalsIgnoreCase(root.path("email_verified").asText(""))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google email is not verified");
            }
            return new GoogleUserInfo(
                    root.path("sub").asText(""),
                    root.path("email").asText(""),
                    root.path("name").asText(""),
                    root.path("picture").asText(""),
                    root.path("aud").asText("")
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Failed to verify Google Sign-In token");
        }
    }

    private String fetchGooglePhoneHttp(String accessToken) {
        try {
            HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create("https://people.googleapis.com/v1/people/me?personFields=phoneNumbers"))
                    .header("Authorization", "Bearer " + accessToken)
                    .timeout(Duration.ofSeconds(8))
                    .GET()
                    .build();
            HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                return null;
            }
            JsonNode phones = objectMapper.readTree(resp.body()).path("phoneNumbers");
            if (phones.isArray() && !phones.isEmpty()) {
                String val = phones.get(0).path("value").asText("").trim();
                return val.isEmpty() ? null : val;
            }
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private static AuthSessionResult toSession(UserAccount user) {
        return new AuthSessionResult(
                user.getAccountKey(),
                user.getDisplayName() != null ? user.getDisplayName() : user.getAccountKey(),
                user.getSessionToken(),
                user.isVerified(),
                user.getAuthProvider() != null ? user.getAuthProvider() : "LOCAL",
                user.getAvatarUrl(),
                user.getPhone()
        );
    }

    private static String newSessionToken() {
        return "sg_" + UUID.randomUUID().toString().replace("-", "");
    }

    private static String hashPassword(String password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        byte[] hash = pbkdf2(password.toCharArray(), salt);
        HexFormat hex = HexFormat.of();
        return hex.formatHex(salt) + ":" + hex.formatHex(hash);
    }

    private static boolean verifyPassword(String password, String stored) {
        String[] parts = stored.split(":", 2);
        if (parts.length != 2) {
            return false;
        }
        HexFormat hex = HexFormat.of();
        byte[] salt = hex.parseHex(parts[0]);
        byte[] expected = hex.parseHex(parts[1]);
        byte[] actual = pbkdf2(password.toCharArray(), salt);
        return MessageDigest.isEqual(expected, actual);
    }

    private static byte[] pbkdf2(char[] password, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password, salt, PBKDF2_ITERATIONS, PBKDF2_KEY_BITS);
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } catch (Exception e) {
            throw new IllegalStateException("PBKDF2 failure", e);
        }
    }

    private static String normalizeKey(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email or phone is required");
        }
        return raw.trim().toLowerCase(Locale.ROOT);
    }
}
