
package com.careerbridge.careerbridge_backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.careerbridge.careerbridge_backend.entity.Branch;

public interface BranchRepository extends JpaRepository<Branch, Integer> {
}

