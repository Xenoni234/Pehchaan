package com.pehchaan.scheme.service;

import com.pehchaan.scheme.dto.WorkerSchemeListResponse;
import com.pehchaan.scheme.dto.WorkerSchemeResponse;
import com.pehchaan.scheme.repository.WorkerSchemeRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.scheme.repository.GovernmentSchemeRepository;
import com.pehchaan.scheme.entity.GovernmentScheme;
import com.pehchaan.scheme.entity.WorkerScheme;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.pehchaan.worker.repository.WorkerRepository;

import java.time.ZonedDateTime;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerSchemeService {

    private final WorkerRepository workerRepository;
    private final WorkerSchemeRepository workerSchemeRepository;
    private final GovernmentSchemeRepository governmentSchemeRepository;

    public WorkerSchemeService(WorkerRepository workerRepository, WorkerSchemeRepository workerSchemeRepository, GovernmentSchemeRepository governmentSchemeRepository) {
        this.workerRepository = workerRepository;
        this.workerSchemeRepository = workerSchemeRepository;
        this.governmentSchemeRepository = governmentSchemeRepository;
    }

    @Transactional(readOnly = true)
    public WorkerSchemeListResponse getMySchemes(String auth0UserId) {
        UUID userId = UUID.fromString(auth0UserId);

        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new WorkerNotFoundException("Worker profile not found"));

        List<WorkerSchemeResponse> responses = workerSchemeRepository.findByWorkerIdWithScheme(worker.getId())
                .stream()
                .map(ws -> new WorkerSchemeResponse(
                        ws.getId(),
                        ws.getScheme().getId(),
                        ws.getScheme().getName(),
                        ws.getScheme().getShortDescription(),
                        ws.getScheme().getProvider(),
                        ws.getScheme().getCategory(),
                        ws.getScheme().getOfficialUrl(),
                        ws.getScheme().getEligibilitySummary(),
                        ws.getScheme().getBenefitsSummary(),
                        ws.getScheme().getApplicationMethod(),
                        ws.getScheme().getStatus(),
                        ws.getStatus(),
                        ws.getSubmittedAt(),
                        ws.getLastUpdatedAt(),
                        ws.getRemarks()
                ))
                .collect(Collectors.toCollection(java.util.ArrayList::new));

        // Also offer every active scheme the worker hasn't started yet, as DRAFT (the portal shows "Apply").
        java.util.Set<UUID> started = responses.stream().map(WorkerSchemeResponse::schemeId).collect(Collectors.toSet());
        governmentSchemeRepository.findAll().stream()
                .filter(gs -> "ACTIVE".equals(gs.getStatus()) && !started.contains(gs.getId()))
                .sorted(java.util.Comparator.comparing(GovernmentScheme::getName))
                .map(gs -> new WorkerSchemeResponse(
                        null,
                        gs.getId(),
                        gs.getName(),
                        gs.getShortDescription(),
                        gs.getProvider(),
                        gs.getCategory(),
                        gs.getOfficialUrl(),
                        gs.getEligibilitySummary(),
                        gs.getBenefitsSummary(),
                        gs.getApplicationMethod(),
                        gs.getStatus(),
                        "DRAFT",
                        null,
                        null,
                        null
                ))
                .forEach(responses::add);

        return new WorkerSchemeListResponse(responses);
    }

    @Transactional
    public WorkerSchemeResponse applyForScheme(String auth0UserId, UUID schemeId) {
        UUID userId = UUID.fromString(auth0UserId);

        Worker worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));

        GovernmentScheme scheme = governmentSchemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));

        if (!"ACTIVE".equals(scheme.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This scheme is currently unavailable for applications.");
        }

        WorkerScheme workerScheme = workerSchemeRepository.findByWorkerIdAndSchemeId(worker.getId(), schemeId)
                .orElse(null);

        ZonedDateTime now = ZonedDateTime.now();

        if (workerScheme == null) {
            // First time application
            workerScheme = new WorkerScheme();
            workerScheme.setWorker(worker);
            workerScheme.setScheme(scheme);
            workerScheme.setStatus("SUBMITTED");
            workerScheme.setSubmittedAt(now);
            workerScheme.setLastUpdatedAt(now);
        } else {
            String currentStatus = workerScheme.getStatus();
            if ("DRAFT".equals(currentStatus) || "REJECTED".equals(currentStatus)) {
                workerScheme.setStatus("SUBMITTED");
                workerScheme.setSubmittedAt(now);
                workerScheme.setLastUpdatedAt(now);
            } else if ("SUBMITTED".equals(currentStatus)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this scheme.");
            } else if ("UNDER_REVIEW".equals(currentStatus) || "APPROVED".equals(currentStatus) || "COMPLETED".equals(currentStatus)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot re-apply for this scheme at this time.");
            } else if ("ACTION_REQUIRED".equals(currentStatus)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Action is required on your existing application before resubmitting.");
            } else {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot apply for this scheme.");
            }
        }

        workerScheme = workerSchemeRepository.save(workerScheme);

        return new WorkerSchemeResponse(
                workerScheme.getId(),
                scheme.getId(),
                scheme.getName(),
                scheme.getShortDescription(),
                scheme.getProvider(),
                scheme.getCategory(),
                scheme.getOfficialUrl(),
                scheme.getEligibilitySummary(),
                scheme.getBenefitsSummary(),
                scheme.getApplicationMethod(),
                scheme.getStatus(),
                workerScheme.getStatus(),
                workerScheme.getSubmittedAt(),
                workerScheme.getLastUpdatedAt(),
                workerScheme.getRemarks()
        );
    }
}
