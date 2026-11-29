
package com.careerbridge.careerbridge_backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "BRANCH")
public class Branch {

    @Id
    @Column(name = "branch_id")
    private Integer branchId;

    @Column(name = "branch_name", nullable = false, unique = true, length = 100)
    private String branchName;

    public Branch() {
    }

    public Integer getBranchId() {
        return branchId;
    }

    public void setBranchId(Integer branchId) {
        this.branchId = branchId;
    }

    public String getBranchName() {
        return branchName;
    }

    public void setBranchName(String branchName) {
        this.branchName = branchName;
    }
}
