package com.pehchaan.scheme.repository;

import com.pehchaan.scheme.entity.WorkerScheme;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WorkerSchemeRepository extends JpaRepository<WorkerScheme, UUID> {
    @Query("SELECT ws FROM WorkerScheme ws JOIN FETCH ws.scheme WHERE ws.worker.id = :workerId ORDER BY ws.lastUpdatedAt DESC, ws.createdAt DESC")
    List<WorkerScheme> findByWorkerIdWithScheme(@Param("workerId") UUID workerId);

    Optional<WorkerScheme> findByWorkerIdAndSchemeId(UUID workerId, UUID schemeId);
}
