package com.vedas.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vedas.model.UserAccount;
import com.vedas.repository.UserAccountRepository;
import com.vedas.service.AuthService.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class AuthServiceTest {

    private UserAccountRepository inMemoryRepo() {
        Map<String, UserAccount> store = new HashMap<>();
        return (UserAccountRepository) Proxy.newProxyInstance(
                UserAccountRepository.class.getClassLoader(),
                new Class<?>[]{UserAccountRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findByAccountKeyIgnoreCase" -> {
                        String key = ((String) args[0]).toLowerCase();
                        yield Optional.ofNullable(store.get(key));
                    }
                    case "findBySessionToken" -> {
                        String tok = (String) args[0];
                        yield store.values().stream()
                                .filter(u -> tok.equals(u.getSessionToken()))
                                .findFirst();
                    }
                    case "save" -> {
                        UserAccount u = (UserAccount) args[0];
                        store.put(u.getAccountKey().toLowerCase(), u);
                        yield u;
                    }
                    default -> null;
                }
        );
    }

    @Test
    void signupLoginAndLogoutFlow() {
        AuthService service = new AuthService(inMemoryRepo(), true, "", new ObjectMapper(), null);

        AuthSessionResult signed = service.signup("TestUser@Cosmoshub.in", "Test User", "secret123", "+919999999999");
        assertEquals("testuser@cosmoshub.in", signed.accountKey());
        assertEquals("Test User", signed.displayName());
        assertEquals("LOCAL", signed.authProvider());
        assertTrue(signed.verified());
        assertNotNull(signed.sessionToken());

        assertThrows(ResponseStatusException.class, () ->
                service.login("testuser@cosmoshub.in", "wrongpass"));

        AuthSessionResult loggedIn = service.login("testuser@cosmoshub.in", "secret123");
        assertEquals("testuser@cosmoshub.in", loggedIn.accountKey());
        assertNotNull(loggedIn.sessionToken());

        AuthSessionResult me = service.me(loggedIn.sessionToken());
        assertEquals("Test User", me.displayName());

        service.logout(loggedIn.sessionToken());
        assertThrows(ResponseStatusException.class, () -> service.me(loggedIn.sessionToken()));
    }

    @Test
    void googleSignInUpsertsUserAndIssuesSession() {
        AuthService.GoogleTokenVerifier verifier = tok -> new GoogleUserInfo(
                "google-sub-123",
                "GoogleUser@Gmail.com",
                "Google User",
                "https://example.com/avatar.png",
                "test-client-id"
        );
        AuthService service = new AuthService(inMemoryRepo(), false, "test-client-id", new ObjectMapper(), verifier);

        AuthSessionResult res = service.googleLogin("fake-id-token");
        assertEquals("googleuser@gmail.com", res.accountKey());
        assertEquals("Google User", res.displayName());
        assertEquals("GOOGLE", res.authProvider());
        assertEquals("https://example.com/avatar.png", res.avatarUrl());
        assertTrue(res.verified());
        assertNotNull(res.sessionToken());
    }

    @Test
    void otpFlowRoutesEmailAndWhatsAppAndVerifies() {
        OtpDeliveryService stubDelivery = new OtpDeliveryService(
                new org.springframework.beans.factory.ObjectProvider<>() {
                    @Override public org.springframework.mail.javamail.JavaMailSender getObject() { return null; }
                    @Override public org.springframework.mail.javamail.JavaMailSender getObject(Object... args) { return null; }
                    @Override public org.springframework.mail.javamail.JavaMailSender getIfAvailable() { return null; }
                    @Override public org.springframework.mail.javamail.JavaMailSender getIfUnique() { return null; }
                },
                "", "", "", "", "", "", "", "", new ObjectMapper()) {
            @Override
            public DeliveryOutcome sendOtp(String recipient, String otp, String displayName, String preferredChannel) {
                String ch = recipient.contains("@") ? "EMAIL" : "WHATSAPP";
                return new DeliveryOutcome(true, ch, "Sent via " + ch);
            }
        };

        AuthService service = new AuthService(inMemoryRepo(), true, "", "", new ObjectMapper(), null, stubDelivery);

        OtpRequestResult emailOtp = service.requestOtp("user@example.com", "User", "auto");
        assertTrue(emailOtp.delivered());
        assertEquals("EMAIL", emailOtp.channel());
        assertNotNull(emailOtp.devOtpPreview());

        AuthSessionResult verifiedEmail = service.verifyOtp("user@example.com", emailOtp.devOtpPreview());
        assertTrue(verifiedEmail.verified());
        assertNotNull(verifiedEmail.sessionToken());

        OtpRequestResult waOtp = service.requestOtp("+919876543210", "User", "whatsapp");
        assertTrue(waOtp.delivered());
        assertEquals("WHATSAPP", waOtp.channel());
        assertNotNull(waOtp.devOtpPreview());

        AuthSessionResult verifiedWa = service.verifyOtp("+919876543210", waOtp.devOtpPreview());
        assertTrue(verifiedWa.verified());
    }
}
