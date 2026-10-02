package com.pehchaan.worker.repository;

import com.pehchaan.worker.entity.Worker;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface WorkerRepository extends JpaRepository<Worker, UUID> {
    Optional<Worker> findByUserId(UUID userId);
}
