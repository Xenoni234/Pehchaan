package com.pehchaan.skill.service;

import com.pehchaan.skill.dto.WorkerSkillListResponse;
import com.pehchaan.skill.dto.WorkerSkillResponse;
import com.pehchaan.skill.repository.WorkerSkillRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerSkillService {

    private final WorkerRepository workerRepository;
    private final WorkerSkillRepository workerSkillRepository;
    private final com.pehchaan.skill.repository.MasterSkillRepository masterSkillRepository;

    public WorkerSkillService(WorkerRepository workerRepository, WorkerSkillRepository workerSkillRepository) {
        this(workerRepository, workerSkillRepository, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public WorkerSkillService(WorkerRepository workerRepository, WorkerSkillRepository workerSkillRepository,
                              com.pehchaan.skill.repository.MasterSkillRepository masterSkillRepository) {
        this.workerRepository = workerRepository;
        this.workerSkillRepository = workerSkillRepository;
        this.masterSkillRepository = masterSkillRepository;
    }

    @Transactional(readOnly = true)
    public List<com.pehchaan.skill.dto.SkillCatalogItem> getCatalog() {
        return masterSkillRepository.findByStatusOrderByNameAsc("ACTIVE").stream()
                .map(s -> new com.pehchaan.skill.dto.SkillCatalogItem(s.getId(), s.getName(), s.getCategory(), s.getDescription()))
                .collect(Collectors.toList());
    }

    /** A worker adds a skill; it stays PENDING until an admin verifies it in the web app. */
    @Transactional
    public WorkerSkillResponse addSkill(String auth0UserId, com.pehchaan.skill.dto.AddSkillRequest request) {
        Worker worker = workerRepository.findByUserId(UUID.fromString(auth0UserId))
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));
        var skill = masterSkillRepository.findById(request.skillId())
                .filter(s -> "ACTIVE".equals(s.getStatus()))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Skill not found"));
        if (workerSkillRepository.existsByWorkerIdAndMasterSkillId(worker.getId(), skill.getId())) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.CONFLICT, "This skill is already on your profile");
        }
        var ws = new com.pehchaan.skill.entity.WorkerSkill();
        ws.setId(UUID.randomUUID());
        ws.setWorker(worker);
        ws.setMasterSkill(skill);
        ws.setProficiencyLevel(request.proficiencyLevel());
        ws.setVerificationStatus("PENDING");
        ws.setCreatedAt(java.time.ZonedDateTime.now());
        workerSkillRepository.saveAndFlush(ws);
        return new WorkerSkillResponse(ws.getId(), skill.getId(), skill.getName(), skill.getCategory(),
                skill.getDescription(), ws.getProficiencyLevel(), ws.getVerificationStatus(), null);
    }

    @Transactional(readOnly = true)
    public WorkerSkillListResponse getMySkills(String auth0UserId) {
        UUID userId = UUID.fromString(auth0UserId);

        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        List<WorkerSkillResponse> responses = workerSkillRepository.findByWorkerIdOrderByCreatedAtDesc(worker.getId())
                .stream()
                .map(ws -> new WorkerSkillResponse(
                        ws.getId(),
                        ws.getMasterSkill().getId(),
                        ws.getMasterSkill().getName(),
                        ws.getMasterSkill().getCategory(),
                        ws.getMasterSkill().getDescription(),
                        ws.getProficiencyLevel(),
                        ws.getVerificationStatus(),
                        ws.getVerifiedAt()
                ))
                .collect(Collectors.toList());

        return new WorkerSkillListResponse(responses);
    }
}
