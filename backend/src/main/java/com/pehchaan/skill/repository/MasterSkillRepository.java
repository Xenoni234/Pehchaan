package com.pehchaan.skill.repository;

import com.pehchaan.skill.entity.MasterSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface MasterSkillRepository extends JpaRepository<MasterSkill, UUID> {
    java.util.List<MasterSkill> findByStatusOrderByNameAsc(String status);
}
