package com.pehchaan.wage.repository;

import com.pehchaan.wage.entity.WageRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WageRecordRepository extends JpaRepository<WageRecord, UUID> {
    List<WageRecord> findByEmploymentWorkerIdOrderByPeriodEndDesc(UUID workerId);
    
    @org.springframework.data.jpa.repository.Query("SELECT w FROM WageRecord w WHERE w.employment.contractor.id = :contractorId " +
            "AND (:employmentId IS NULL OR w.employment.id = :employmentId) " +
            "AND (:paymentStatus IS NULL OR w.paymentStatus = :paymentStatus) " +
            "AND (cast(:periodStart as date) IS NULL OR w.periodStart >= :periodStart) " +
            "AND (cast(:periodEnd as date) IS NULL OR w.periodEnd <= :periodEnd) " +
            "ORDER BY w.periodEnd DESC")
    List<WageRecord> findByContractorFilters(
            @org.springframework.data.repository.query.Param("contractorId") UUID contractorId,
            @org.springframework.data.repository.query.Param("employmentId") UUID employmentId,
            @org.springframework.data.repository.query.Param("paymentStatus") String paymentStatus,
            @org.springframework.data.repository.query.Param("periodStart") java.time.LocalDate periodStart,
            @org.springframework.data.repository.query.Param("periodEnd") java.time.LocalDate periodEnd);

    Optional<WageRecord> findByIdAndEmploymentContractorId(UUID id, UUID contractorId);
}
