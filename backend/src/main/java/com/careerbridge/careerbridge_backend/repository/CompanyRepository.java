
package com.careerbridge.careerbridge_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.careerbridge.careerbridge_backend.entity.Company;

@Repository
public interface CompanyRepository extends JpaRepository<Company, Integer> {

    Optional<Company> findByEmail(String email);

    boolean existsByEmail(String email);

    List<Company> findByVerificationStatus(String verificationStatus);
}
