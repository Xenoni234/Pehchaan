package com.pehchaan.opportunity.repository;

import com.pehchaan.opportunity.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {
    List<JobApplication> findByWorkerId(UUID workerId);

    List<JobApplication> findByJobIdOrderByCreatedAtDesc(UUID jobId);

    boolean existsByJobIdAndWorkerId(UUID jobId, UUID workerId);
}
