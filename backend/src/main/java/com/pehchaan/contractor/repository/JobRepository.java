package com.pehchaan.contractor.repository;

import com.pehchaan.contractor.entity.Job;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface JobRepository extends JpaRepository<Job, UUID> {
    List<Job> findByContractorIdOrderByStartDateDesc(UUID contractorId);

    // Open jobs any worker can apply to (portal "Opportunities").
    List<Job> findTop50ByStatusOrderByCreatedAtDesc(String status);
    Optional<Job> findByIdAndContractorId(UUID id, UUID contractorId);
}
