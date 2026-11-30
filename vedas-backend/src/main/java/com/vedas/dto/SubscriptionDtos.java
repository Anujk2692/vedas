package com.vedas.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class SubscriptionDtos {

    public record PlanInfo(
            String code,
            String titleEn,
            String titleHi,
            String priceDisplay,
            String billingNoteEn,
            String billingNoteHi,
            int durationDays,
            int amountPaise
    ) {}

    public record ModuleInfo(
            String code,
            String titleEn,
            String titleHi
    ) {}

    public record StatusResponse(
            String accountKey,
            String moduleCode,
            boolean active,
            String planCode,
            String status,
            String provider,
            boolean sandboxMode,
            boolean devTestingEnabled,
            boolean razorpayConfigured,
            String expiresAt,
            List<String> unlockedModules,
            List<PlanInfo> plans,
            List<ModuleInfo> modules
    ) {}

    public record RazorpayOrderResponse(
            String keyId,
            String orderId,
            int amountPaise,
            String currency,
            String planCode,
            String moduleCode,
            String planName,
            String accountKey
    ) {}

    public static class ActivateRequest {
        @NotBlank(message = "accountKey is required")
        @Size(max = 160)
        private String accountKey;

        @Size(max = 40)
        private String moduleCode;

        @NotBlank(message = "planCode is required")
        @Size(max = 32)
        private String planCode;

        @Size(max = 32)
        private String provider;

        @Size(max = 160)
        private String transactionId;

        private boolean sandbox;

        public String getAccountKey() { return accountKey; }
        public void setAccountKey(String accountKey) { this.accountKey = accountKey; }
        public String getModuleCode() { return moduleCode; }
        public void setModuleCode(String moduleCode) { this.moduleCode = moduleCode; }
        public String getPlanCode() { return planCode; }
        public void setPlanCode(String planCode) { this.planCode = planCode; }
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getTransactionId() { return transactionId; }
        public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
        public boolean isSandbox() { return sandbox; }
        public void setSandbox(boolean sandbox) { this.sandbox = sandbox; }
    }

    public static class CancelRequest {
        @NotBlank(message = "accountKey is required")
        @Size(max = 160)
        private String accountKey;

        @Size(max = 40)
        private String moduleCode;

        public String getAccountKey() { return accountKey; }
        public void setAccountKey(String accountKey) { this.accountKey = accountKey; }
        public String getModuleCode() { return moduleCode; }
        public void setModuleCode(String moduleCode) { this.moduleCode = moduleCode; }
    }

    public static class WebhookRequest {
        @NotBlank
        private String accountKey;
        private String moduleCode;
        @NotBlank
        private String eventType;
        private String planCode;
        private String provider;
        private String transactionId;
        private boolean sandbox;

        public String getAccountKey() { return accountKey; }
        public void setAccountKey(String accountKey) { this.accountKey = accountKey; }
        public String getModuleCode() { return moduleCode; }
        public void setModuleCode(String moduleCode) { this.moduleCode = moduleCode; }
        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }
        public String getPlanCode() { return planCode; }
        public void setPlanCode(String planCode) { this.planCode = planCode; }
        public String getProvider() { return provider; }
        public void setProvider(String provider) { this.provider = provider; }
        public String getTransactionId() { return transactionId; }
        public void setTransactionId(String transactionId) { this.transactionId = transactionId; }
        public boolean isSandbox() { return sandbox; }
        public void setSandbox(boolean sandbox) { this.sandbox = sandbox; }
    }

    public static class RazorpayCreateOrderRequest {
        @NotBlank(message = "accountKey is required")
        @Size(max = 160)
        private String accountKey;

        @Size(max = 40)
        private String moduleCode;

        @NotBlank(message = "planCode is required")
        @Size(max = 32)
        private String planCode;

        public String getAccountKey() { return accountKey; }
        public void setAccountKey(String accountKey) { this.accountKey = accountKey; }
        public String getModuleCode() { return moduleCode; }
        public void setModuleCode(String moduleCode) { this.moduleCode = moduleCode; }
        public String getPlanCode() { return planCode; }
        public void setPlanCode(String planCode) { this.planCode = planCode; }
    }

    public static class RazorpayVerifyRequest {
        @NotBlank(message = "accountKey is required")
        @Size(max = 160)
        private String accountKey;

        @Size(max = 40)
        private String moduleCode;

        @NotBlank(message = "planCode is required")
        @Size(max = 32)
        private String planCode;

        @NotBlank(message = "razorpayOrderId is required")
        @Size(max = 120)
        private String razorpayOrderId;

        @NotBlank(message = "razorpayPaymentId is required")
        @Size(max = 120)
        private String razorpayPaymentId;

        @NotBlank(message = "razorpaySignature is required")
        @Size(max = 200)
        private String razorpaySignature;

        public String getAccountKey() { return accountKey; }
        public void setAccountKey(String accountKey) { this.accountKey = accountKey; }
        public String getModuleCode() { return moduleCode; }
        public void setModuleCode(String moduleCode) { this.moduleCode = moduleCode; }
        public String getPlanCode() { return planCode; }
        public void setPlanCode(String planCode) { this.planCode = planCode; }
        public String getRazorpayOrderId() { return razorpayOrderId; }
        public void setRazorpayOrderId(String razorpayOrderId) { this.razorpayOrderId = razorpayOrderId; }
        public String getRazorpayPaymentId() { return razorpayPaymentId; }
        public void setRazorpayPaymentId(String razorpayPaymentId) { this.razorpayPaymentId = razorpayPaymentId; }
        public String getRazorpaySignature() { return razorpaySignature; }
        public void setRazorpaySignature(String razorpaySignature) { this.razorpaySignature = razorpaySignature; }
    }

    private SubscriptionDtos() {}
}
