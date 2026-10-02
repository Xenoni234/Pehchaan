package com.pehchaan.employment.service;

import com.pehchaan.employment.dto.EmploymentResponse;
import com.pehchaan.employment.dto.EmploymentsListResponse;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.repository.EmploymentRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class WorkerEmploymentService {

    private final EmploymentRepository employmentRepository;
    private final WorkerRepository workerRepository;

    public WorkerEmploymentService(
            EmploymentRepository employmentRepository,
            WorkerRepository workerRepository) {
        this.employmentRepository = employmentRepository;
        this.workerRepository = workerRepository;
    }

    public EmploymentsListResponse getMyEmployments(String auth0UserId) {
        Worker worker = workerRepository.findByUserId(UUID.fromString(auth0UserId))
                .orElseThrow(() -> new com.pehchaan.worker.exception.WorkerNotFoundException("Worker not found"));

        List<Employment> employments = employmentRepository.findByWorkerIdOrderByStartDateDesc(worker.getId());

        List<EmploymentResponse> responseList = employments.stream()
                .map(e -> new EmploymentResponse(
                        e.getId(),
                        e.getWorksite().getName(),
                        e.getContractor().getCompanyName(),
                        e.getWorksite().getCity(),
                        e.getRoleTitle(),
                        // Assignments made without a job (e.g. from the web app) carry a daily wage of their own.
                        e.getJob() != null ? e.getJob().getWageAmount() : e.getWage(),
                        e.getJob() != null ? e.getJob().getWageType() : (e.getWage() != null ? "DAILY" : null),
                        e.getStartDate(),
                        e.getEndDate(),
                        e.getEmploymentStatus()
                ))
                .toList();

        return new EmploymentsListResponse(responseList);
    }
}
