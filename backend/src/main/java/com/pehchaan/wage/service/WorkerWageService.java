package com.pehchaan.wage.service;

import com.pehchaan.employment.entity.Employment;
import com.pehchaan.wage.dto.WageRecordListResponse;
import com.pehchaan.wage.dto.WageRecordResponse;
import com.pehchaan.wage.repository.WageRecordRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerWageService {

    private final WageRecordRepository wageRecordRepository;
    private final WorkerRepository workerRepository;

    public WorkerWageService(WageRecordRepository wageRecordRepository, WorkerRepository workerRepository) {
        this.wageRecordRepository = wageRecordRepository;
        this.workerRepository = workerRepository;
    }

    public WageRecordListResponse getMyWages(String auth0UserId) {
        Worker worker = workerRepository.findByUserId(UUID.fromString(auth0UserId))
                .orElseThrow(() -> new WorkerNotFoundException("Worker not found for user: " + auth0UserId));

        List<WageRecordResponse> wages = wageRecordRepository.findByEmploymentWorkerIdOrderByPeriodEndDesc(worker.getId())
                .stream()
                .map(w -> {
                    Employment emp = w.getEmployment();
                    return new WageRecordResponse(
                            w.getId(),
                            emp.getJob().getWorksite().getContractor().getCompanyName(),
                            emp.getJob().getWorksite().getName(),
                            emp.getJob().getTitle(),
                            w.getPeriodStart(),
                            w.getPeriodEnd(),
                            w.getDaysWorked(),
                            w.getHoursWorked(),
                            w.getGrossAmount(),
                            w.getDeductions(),
                            w.getNetAmount(),
                            w.getPaymentStatus(),
                            w.getPaymentDate()
                    );
                })
                .collect(Collectors.toList());

        return new WageRecordListResponse(wages);
    }
}
