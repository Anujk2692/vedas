package com.vedas.repository;

import com.vedas.model.SubscriptionAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubscriptionAccountRepository extends JpaRepository<SubscriptionAccount, String> {
    List<SubscriptionAccount> findByAccountKeyIgnoreCase(String accountKey);
    Optional<SubscriptionAccount> findByAccountKeyIgnoreCaseAndModuleCodeIgnoreCase(String accountKey, String moduleCode);
}
