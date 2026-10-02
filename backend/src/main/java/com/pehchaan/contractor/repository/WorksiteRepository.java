package com.pehchaan.contractor.repository;

import com.pehchaan.contractor.entity.Worksite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorksiteRepository extends JpaRepository<Worksite, UUID> {
    List<Worksite> findByContractorIdOrderByNameAsc(UUID contractorId);
    Optional<Worksite> findByIdAndContractorId(UUID id, UUID contractorId);
}
