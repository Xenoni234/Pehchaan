package com.pehchaan.skill.repository;

import com.pehchaan.skill.entity.WorkerSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkerSkillRepository extends JpaRepository<WorkerSkill, UUID> {
    List<WorkerSkill> findByWorkerIdOrderByCreatedAtDesc(UUID workerId);

    boolean existsByWorkerIdAndMasterSkillId(UUID workerId, UUID skillId);
}
