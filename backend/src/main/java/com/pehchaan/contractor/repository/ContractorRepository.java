package com.pehchaan.contractor.repository;

import com.pehchaan.employment.entity.Contractor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface ContractorRepository extends JpaRepository<Contractor, UUID> {
    Optional<Contractor> findByUserId(UUID userId);
}
