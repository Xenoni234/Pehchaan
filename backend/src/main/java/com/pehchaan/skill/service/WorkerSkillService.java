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

    public WorkerSkillService(WorkerRepository workerRepository, WorkerSkillRepository workerSkillRepository) {
        this.workerRepository = workerRepository;
        this.workerSkillRepository = workerSkillRepository;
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
