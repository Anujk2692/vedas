package com.vedas.controller;

import com.vedas.service.AuthService;
import com.vedas.service.AuthService.*;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record OtpReq(@NotBlank String accountKey, String displayName, String channel) {}
    public record VerifyOtpReq(@NotBlank String accountKey, @NotBlank String otp) {}
    public record SignupReq(@NotBlank String accountKey, String displayName, @NotBlank String password, String phone) {}
    public record LoginReq(@NotBlank String accountKey, @NotBlank String password) {}
    public record GoogleReq(@NotBlank String idToken, String accessToken) {}
    public record ProfileReq(String displayName, String phone) {}

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/config")
    public AuthConfigResult config() {
        return authService.getConfig();
    }

    @PostMapping("/signup")
    public AuthSessionResult signup(@RequestBody SignupReq req) {
        return authService.signup(req.accountKey(), req.displayName(), req.password(), req.phone());
    }

    @PostMapping("/login")
    public AuthSessionResult login(@RequestBody LoginReq req) {
        return authService.login(req.accountKey(), req.password());
    }

    @PostMapping("/google")
    public AuthSessionResult google(@RequestBody GoogleReq req) {
        return authService.googleLogin(req.idToken(), req.accessToken());
    }

    @PostMapping("/profile")
    public AuthSessionResult updateProfile(
            @RequestHeader(value = "X-Session-Token", required = false) String token,
            @RequestBody ProfileReq req) {
        return authService.updateProfile(token, req.displayName(), req.phone());
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader(value = "X-Session-Token", required = false) String token) {
        authService.logout(token);
    }

    @PostMapping("/request-otp")
    public OtpRequestResult requestOtp(@RequestBody OtpReq req) {
        return authService.requestOtp(req.accountKey(), req.displayName(), req.channel());
    }

    @PostMapping("/verify-otp")
    public AuthSessionResult verifyOtp(@RequestBody VerifyOtpReq req) {
        return authService.verifyOtp(req.accountKey(), req.otp());
    }

    @GetMapping("/me")
    public AuthSessionResult me(@RequestHeader(value = "X-Session-Token", required = false) String token) {
        return authService.me(token);
    }
}
