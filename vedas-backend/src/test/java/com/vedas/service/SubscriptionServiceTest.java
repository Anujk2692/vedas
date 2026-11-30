package com.vedas.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vedas.dto.SubscriptionDtos.*;
import com.vedas.model.SubscriptionAccount;
import com.vedas.repository.SubscriptionAccountRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Proxy;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

class SubscriptionServiceTest {

    private SubscriptionAccountRepository inMemoryRepo() {
        Map<String, SubscriptionAccount> store = new HashMap<>();
        return (SubscriptionAccountRepository) Proxy.newProxyInstance(
                SubscriptionAccountRepository.class.getClassLoader(),
                new Class<?>[]{SubscriptionAccountRepository.class},
                (proxy, method, args) -> switch (method.getName()) {
                    case "findByAccountKeyIgnoreCase" -> {
                        String key = (String) args[0];
                        yield store.values().stream()
                                .filter(a -> a.getAccountKey().equalsIgnoreCase(key))
                                .toList();
                    }
                    case "findByAccountKeyIgnoreCaseAndModuleCodeIgnoreCase" -> {
                        String key = (String) args[0];
                        String mod = (String) args[1];
                        yield Optional.ofNullable(store.get(key.toLowerCase() + "::" + mod.toUpperCase()));
                    }
                    case "save" -> {
                        SubscriptionAccount a = (SubscriptionAccount) args[0];
                        store.put(a.getAccountKey().toLowerCase() + "::" + a.getModuleCode().toUpperCase(), a);
                        yield a;
                    }
                    default -> null;
                }
        );
    }

    @Test
    void supportsPerModule1DayFor1InrAnd30DaysFor21Inr() {
        SubscriptionService service = new SubscriptionService(inMemoryRepo(), true, "secret-123");

        StatusResponse initial = service.getStatus("Test@Example.com", "KUNDLI");
        assertFalse(initial.active());
        assertEquals("FREE", initial.planCode());
        assertEquals(2, initial.plans().size());
        assertEquals(100, initial.plans().get(0).amountPaise());
        assertEquals(1, initial.plans().get(0).durationDays());
        assertEquals(2100, initial.plans().get(1).amountPaise());
        assertEquals(30, initial.plans().get(1).durationDays());

        ActivateRequest devReq = new ActivateRequest();
        devReq.setAccountKey("Test@Example.com");
        devReq.setModuleCode("KUNDLI");
        devReq.setPlanCode("DAILY_1");
        devReq.setSandbox(true);
        StatusResponse activeKundli = service.activate(devReq);
        assertTrue(activeKundli.active());
        assertEquals("DAILY_1", activeKundli.planCode());
        assertTrue(activeKundli.unlockedModules().contains("KUNDLI"));

        // Other modules remain locked until purchased
        assertFalse(service.getStatus("Test@Example.com", "AI_GURU").active());

        CancelRequest cancelReq = new CancelRequest();
        cancelReq.setAccountKey("Test@Example.com");
        cancelReq.setModuleCode("KUNDLI");
        StatusResponse cancelled = service.cancel(cancelReq);
        assertFalse(cancelled.active());
    }

    @Test
    void supportsRazorpayOrderCreationSignatureVerificationAndWebhook() {
        SubscriptionService service = new SubscriptionService(
                inMemoryRepo(),
                true,
                "fallback-secret",
                "rzp_live_12345",
                "rzp_secret_abc",
                "rzp_wh_secret",
                new ObjectMapper(),
                (plan, mod, key, keyId, keySecret) -> "order_test_" + mod + "_" + plan.code()
        );

        RazorpayCreateOrderRequest orderReq = new RazorpayCreateOrderRequest();
        orderReq.setAccountKey("Anuj@Example.com");
        orderReq.setModuleCode("AI_GURU");
        orderReq.setPlanCode("MONTHLY_21");
        RazorpayOrderResponse order = service.createRazorpayOrder(orderReq);
        assertEquals("rzp_live_12345", order.keyId());
        assertEquals("order_test_AI_GURU_MONTHLY_21", order.orderId());
        assertEquals(2100, order.amountPaise());
        assertEquals("AI_GURU", order.moduleCode());

        String validSig = SubscriptionService.hmacSha256Hex("order_test_AI_GURU_MONTHLY_21|pay_999", "rzp_secret_abc");
        RazorpayVerifyRequest verifyReq = new RazorpayVerifyRequest();
        verifyReq.setAccountKey("Anuj@Example.com");
        verifyReq.setModuleCode("AI_GURU");
        verifyReq.setPlanCode("MONTHLY_21");
        verifyReq.setRazorpayOrderId("order_test_AI_GURU_MONTHLY_21");
        verifyReq.setRazorpayPaymentId("pay_999");
        verifyReq.setRazorpaySignature(validSig);

        StatusResponse verified = service.verifyRazorpayPayment(verifyReq);
        assertTrue(verified.active());
        assertEquals("MONTHLY_21", verified.planCode());
        assertEquals("RAZORPAY", verified.provider());

        verifyReq.setRazorpaySignature("tampered_signature");
        assertThrows(ResponseStatusException.class, () -> service.verifyRazorpayPayment(verifyReq));

        String rawWebhook = """
                {
                  "event": "payment.captured",
                  "payload": {
                    "payment": {
                      "entity": {
                        "id": "pay_wh_1",
                        "notes": {
                          "accountKey": "anuj@example.com",
                          "moduleCode": "PUJA",
                          "planCode": "DAILY_1"
                        }
                      }
                    }
                  }
                }
                """;
        String whSig = SubscriptionService.hmacSha256Hex(rawWebhook, "rzp_wh_secret");
        StatusResponse whRes = service.handleRazorpayWebhook(whSig, rawWebhook);
        assertTrue(whRes.active());
        assertTrue(whRes.unlockedModules().contains("PUJA"));
    }
}
