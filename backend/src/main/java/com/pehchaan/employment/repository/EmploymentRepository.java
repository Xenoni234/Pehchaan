package com.pehchaan.employment.repository;

import com.pehchaan.employment.entity.Employment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmploymentRepository extends JpaRepository<Employment, UUID> {
    List<Employment> findByWorkerIdOrderByStartDateDesc(UUID workerId);
    
    List<Employment> findByContractorIdOrderByStartDateDesc(UUID contractorId);
    
    Optional<Employment> findByIdAndContractorId(UUID id, UUID contractorId);
    
    boolean existsByWorkerIdAndJobIdAndEmploymentStatus(UUID workerId, UUID jobId, String status);
}
