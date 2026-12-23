package com.vedas.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * Delivers 6-digit login OTPs via Email (Spring JavaMailSender / SMTP)
 * or WhatsApp (Meta WhatsApp Cloud API or Twilio WhatsApp API).
 */
@Service
public class OtpDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(OtpDeliveryService.class);

    public record DeliveryOutcome(boolean delivered, String channel, String detail) {}

    private final JavaMailSender mailSender;
    private final String mailHost;
    private final String mailFrom;
    private final String resendApiKey;
    private final String brevoApiKey;
    private final String whatsappToken;
    private final String whatsappPhoneNumberId;
    private final String whatsappTemplate;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioWhatsappFrom;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Autowired
    public OtpDeliveryService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${spring.mail.host:}") String mailHost,
            @Value("${vedas.mail.from:allservice@cosmoshub.in}") String mailFrom,
            @Value("${vedas.mail.resend-api-key:}") String resendApiKey,
            @Value("${vedas.mail.brevo-api-key:}") String brevoApiKey,
            @Value("${vedas.whatsapp.token:}") String whatsappToken,
            @Value("${vedas.whatsapp.phone-number-id:}") String whatsappPhoneNumberId,
            @Value("${vedas.whatsapp.template:}") String whatsappTemplate,
            @Value("${vedas.twilio.account-sid:}") String twilioSid,
            @Value("${vedas.twilio.auth-token:}") String twilioToken,
            @Value("${vedas.twilio.whatsapp-from:}") String twilioWhatsappFrom,
            ObjectMapper objectMapper) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailHost = trim(mailHost);
        this.mailFrom = trim(mailFrom);
        this.resendApiKey = trim(resendApiKey);
        this.brevoApiKey = trim(brevoApiKey);
        this.whatsappToken = trim(whatsappToken);
        this.whatsappPhoneNumberId = trim(whatsappPhoneNumberId);
        this.whatsappTemplate = trim(whatsappTemplate);
        this.twilioSid = trim(twilioSid);
        this.twilioToken = trim(twilioToken);
        this.twilioWhatsappFrom = trim(twilioWhatsappFrom);
        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
    }

    public OtpDeliveryService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            String mailHost,
            String mailFrom,
            String whatsappToken,
            String whatsappPhoneNumberId,
            String whatsappTemplate,
            String twilioSid,
            String twilioToken,
            String twilioWhatsappFrom,
            ObjectMapper objectMapper) {
        this(mailSenderProvider, mailHost, mailFrom, "", "", whatsappToken, whatsappPhoneNumberId,
                whatsappTemplate, twilioSid, twilioToken, twilioWhatsappFrom, objectMapper);
    }

    public DeliveryOutcome sendOtp(String recipient, String otp, String displayName, String preferredChannel) {
        String target = recipient == null ? "" : recipient.trim();
        String pref = preferredChannel == null ? "auto" : preferredChannel.trim().toLowerCase();

        boolean looksLikeEmail = target.contains("@");
        if ("email".equals(pref) || ("auto".equals(pref) && looksLikeEmail)) {
            if (!looksLikeEmail) {
                return new DeliveryOutcome(false, "EMAIL", "Invalid email address for Email OTP");
            }
            return sendEmailOtp(target, otp, displayName);
        }

        return sendWhatsAppOtp(target, otp);
    }

    public DeliveryOutcome sendEmailOtp(String toEmail, String otp, String displayName) {
        String subject = "Sanatan Gyan — Your Login OTP: " + otp;
        String greeting = (displayName != null && !displayName.isBlank()) ? "Namaste " + displayName.trim() + "," : "Namaste,";
        String bodyText = greeting + "\n\nYour Sanatan Gyan verification code is: " + otp
                + "\nThis OTP is valid for 10 minutes.\n\nIf you did not request this, please ignore this email.\n— Sanatan Gyan";
        String senderEmail = !mailFrom.isEmpty() ? mailFrom : "allservice@cosmoshub.in";

        if (!brevoApiKey.isEmpty()) {
            DeliveryOutcome brevoRes = sendViaBrevo(toEmail, senderEmail, subject, bodyText);
            if (brevoRes.delivered()) return brevoRes;
            if (resendApiKey.isEmpty() && (mailSender == null || mailHost.isEmpty())) return brevoRes;
        }
        if (!resendApiKey.isEmpty()) {
            DeliveryOutcome resendRes = sendViaResend(toEmail, senderEmail, subject, bodyText);
            if (resendRes.delivered() || mailSender == null || mailHost.isEmpty()) return resendRes;
        }

        if (mailSender == null || mailHost.isEmpty()) {
            log.warn("Email OTP not sent to {} — set BREVO_API_KEY, RESEND_API_KEY, or SMTP credentials.", toEmail);
            return new DeliveryOutcome(false, "EMAIL", "Email not configured (set BREVO_API_KEY, RESEND_API_KEY, or SPRING_MAIL_HOST)");
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(senderEmail);
            msg.setTo(toEmail);
            msg.setSubject(subject);
            msg.setText(bodyText);
            mailSender.send(msg);
            return new DeliveryOutcome(true, "EMAIL", "OTP sent via Email to " + toEmail);
        } catch (Exception ex) {
            log.error("Failed to send Email OTP to {}: {}", toEmail, ex.getMessage());
            return new DeliveryOutcome(false, "EMAIL", "Email delivery failed: " + ex.getMessage());
        }
    }

    private DeliveryOutcome sendViaBrevo(String toEmail, String senderEmail, String subject, String bodyText) {
        try {
            Map<String, Object> payload = Map.of(
                    "sender", Map.of("name", "Sanatan Gyan", "email", senderEmail),
                    "to", List.of(Map.of("email", toEmail)),
                    "subject", subject,
                    "textContent", bodyText
            );
            HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.brevo.com/v3/smtp/email"))
                    .timeout(Duration.ofSeconds(12))
                    .header("api-key", brevoApiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return new DeliveryOutcome(true, "EMAIL", "OTP sent via Brevo Email to " + toEmail);
            }
            log.error("Brevo API error ({}): {}", resp.statusCode(), resp.body());
            return new DeliveryOutcome(false, "EMAIL", "Brevo API error (status " + resp.statusCode() + ")");
        } catch (Exception ex) {
            log.error("Brevo Email OTP error: {}", ex.getMessage());
            return new DeliveryOutcome(false, "EMAIL", "Brevo delivery failed: " + ex.getMessage());
        }
    }

    private DeliveryOutcome sendViaResend(String toEmail, String senderEmail, String subject, String bodyText) {
        try {
            Map<String, Object> payload = Map.of(
                    "from", "Sanatan Gyan <" + senderEmail + ">",
                    "to", List.of(toEmail),
                    "subject", subject,
                    "text", bodyText
            );
            HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.resend.com/emails"))
                    .timeout(Duration.ofSeconds(12))
                    .header("Authorization", "Bearer " + resendApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return new DeliveryOutcome(true, "EMAIL", "OTP sent via Resend Email to " + toEmail);
            }
            log.error("Resend API error ({}): {}", resp.statusCode(), resp.body());
            return new DeliveryOutcome(false, "EMAIL", "Resend API error (status " + resp.statusCode() + ")");
        } catch (Exception ex) {
            log.error("Resend Email OTP error: {}", ex.getMessage());
            return new DeliveryOutcome(false, "EMAIL", "Resend delivery failed: " + ex.getMessage());
        }
    }

    public DeliveryOutcome sendWhatsAppOtp(String rawPhone, String otp) {
        String e164 = normalizeE164Digits(rawPhone);
        if (e164.length() < 10) {
            return new DeliveryOutcome(false, "WHATSAPP", "Invalid WhatsApp phone number");
        }

        if (!whatsappToken.isEmpty() && !whatsappPhoneNumberId.isEmpty()) {
            return sendViaMetaCloudApi(e164, otp);
        }
        if (!twilioSid.isEmpty() && !twilioToken.isEmpty() && !twilioWhatsappFrom.isEmpty()) {
            return sendViaTwilio(e164, otp);
        }

        log.warn("WhatsApp OTP not sent to +{} — WhatsApp API credentials not configured.", e164);
        return new DeliveryOutcome(false, "WHATSAPP", "WhatsApp API not configured (set VEDAS_WHATSAPP_TOKEN & VEDAS_WHATSAPP_PHONE_NUMBER_ID, or Twilio credentials)");
    }

    private DeliveryOutcome sendViaMetaCloudApi(String e164Digits, String otp) {
        try {
            String url = "https://graph.facebook.com/v20.0/" + whatsappPhoneNumberId + "/messages";
            Map<String, Object> payload;
            if (!whatsappTemplate.isEmpty()) {
                payload = Map.of(
                        "messaging_product", "whatsapp",
                        "to", e164Digits,
                        "type", "template",
                        "template", Map.of(
                                "name", whatsappTemplate,
                                "language", Map.of("code", "en"),
                                "components", List.of(Map.of(
                                        "type", "body",
                                        "parameters", List.of(Map.of("type", "text", "text", otp))
                                ))
                        )
                );
            } else {
                payload = Map.of(
                        "messaging_product", "whatsapp",
                        "recipient_type", "individual",
                        "to", e164Digits,
                        "type", "text",
                        "text", Map.of(
                                "preview_url", false,
                                "body", "Namaste! Your Sanatan Gyan OTP is *" + otp + "*. Valid for 10 minutes."
                        )
                );
            }

            String json = objectMapper.writeValueAsString(payload);
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(12))
                    .header("Authorization", "Bearer " + whatsappToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return new DeliveryOutcome(true, "WHATSAPP", "OTP sent via WhatsApp to +" + e164Digits);
            }
            log.error("Meta WhatsApp API error ({}): {}", resp.statusCode(), resp.body());
            return new DeliveryOutcome(false, "WHATSAPP", "WhatsApp API rejected message (status " + resp.statusCode() + ")");
        } catch (Exception ex) {
            log.error("Meta WhatsApp OTP error: {}", ex.getMessage());
            return new DeliveryOutcome(false, "WHATSAPP", "WhatsApp delivery failed: " + ex.getMessage());
        }
    }

    private DeliveryOutcome sendViaTwilio(String e164Digits, String otp) {
        try {
            String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioSid + "/Messages.json";
            String from = twilioWhatsappFrom.startsWith("whatsapp:") ? twilioWhatsappFrom : "whatsapp:" + twilioWhatsappFrom;
            String to = "whatsapp:+" + e164Digits;
            String body = "Namaste! Your Sanatan Gyan OTP is " + otp + ". Valid for 10 minutes.";

            String form = "To=" + enc(to) + "&From=" + enc(from) + "&Body=" + enc(body);
            String basicAuth = Base64.getEncoder().encodeToString((twilioSid + ":" + twilioToken).getBytes(StandardCharsets.UTF_8));

            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(12))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
                return new DeliveryOutcome(true, "WHATSAPP", "OTP sent via WhatsApp to +" + e164Digits);
            }
            log.error("Twilio WhatsApp API error ({}): {}", resp.statusCode(), resp.body());
            return new DeliveryOutcome(false, "WHATSAPP", "Twilio WhatsApp error (status " + resp.statusCode() + ")");
        } catch (Exception ex) {
            log.error("Twilio WhatsApp OTP error: {}", ex.getMessage());
            return new DeliveryOutcome(false, "WHATSAPP", "Twilio delivery failed: " + ex.getMessage());
        }
    }

    static String normalizeE164Digits(String raw) {
        if (raw == null) return "";
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 10) {
            return "91" + digits;
        }
        return digits;
    }

    private static String enc(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8);
    }

    private static String trim(String val) {
        return val != null ? val.trim() : "";
    }
}
