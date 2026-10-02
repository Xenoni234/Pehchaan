package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.ContractorWageCreateRequest;
import com.pehchaan.contractor.dto.ContractorWageResponse;
import com.pehchaan.contractor.dto.ContractorWageUpdateRequest;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.repository.EmploymentRepository;
import com.pehchaan.wage.entity.WageRecord;
import com.pehchaan.wage.repository.WageRecordRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class ContractorWageService {

    private final WageRecordRepository wageRecordRepository;
    private final ContractorRepository contractorRepository;
    private final EmploymentRepository employmentRepository;

    public ContractorWageService(WageRecordRepository wageRecordRepository, ContractorRepository contractorRepository, EmploymentRepository employmentRepository) {
        this.wageRecordRepository = wageRecordRepository;
        this.contractorRepository = contractorRepository;
        this.employmentRepository = employmentRepository;
    }

    private Contractor getContractor(UUID userId) {
        return contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not a contractor"));
    }

    @Transactional(readOnly = true)
    public List<ContractorWageResponse> getWages(UUID userId, UUID employmentId, String paymentStatus, LocalDate periodStart, LocalDate periodEnd) {
        Contractor contractor = getContractor(userId);
        
        List<WageRecord> records = wageRecordRepository.findByContractorFilters(
                contractor.getId(), employmentId, paymentStatus, periodStart, periodEnd);
                
        return records.stream().map(this::mapToResponse).toList();
    }

    @Transactional(readOnly = true)
    public ContractorWageResponse getWageById(UUID userId, UUID wageId) {
        Contractor contractor = getContractor(userId);
        
        WageRecord record = wageRecordRepository.findByIdAndEmploymentContractorId(wageId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Wage record not found"));
                
        return mapToResponse(record);
    }

    @Transactional
    public ContractorWageResponse createWage(UUID userId, ContractorWageCreateRequest request) {
        Contractor contractor = getContractor(userId);
        
        Employment employment = employmentRepository.findByIdAndContractorId(request.employmentId(), contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"));

        if (request.periodStart().isAfter(request.periodEnd())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period start cannot be after period end");
        }

        if (request.periodStart().isBefore(employment.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period start cannot be before employment start date");
        }

        if ("COMPLETED".equals(employment.getEmploymentStatus()) && employment.getEndDate() != null && request.periodEnd().isAfter(employment.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period end cannot be after employment end date");
        }

        if (request.netAmount().compareTo(request.grossAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Net amount cannot exceed gross amount");
        }

        WageRecord record = new WageRecord();
        record.setEmployment(employment);
        record.setPeriodStart(request.periodStart());
        record.setPeriodEnd(request.periodEnd());
        record.setDaysWorked(request.daysWorked());
        record.setHoursWorked(request.hoursWorked());
        record.setGrossAmount(request.grossAmount());
        record.setDeductions(request.deductions() != null ? request.deductions() : java.math.BigDecimal.ZERO);
        record.setNetAmount(request.netAmount());
        record.setPaymentStatus("PENDING");

        record = wageRecordRepository.save(record);
        return mapToResponse(record);
    }

    @Transactional
    public ContractorWageResponse updateWage(UUID userId, UUID wageId, ContractorWageUpdateRequest request) {
        Contractor contractor = getContractor(userId);
        
        WageRecord record = wageRecordRepository.findByIdAndEmploymentContractorId(wageId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Wage record not found"));

        Employment employment = record.getEmployment();

        if (request.periodStart().isAfter(request.periodEnd())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period start cannot be after period end");
        }

        if (request.periodStart().isBefore(employment.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period start cannot be before employment start date");
        }

        if ("COMPLETED".equals(employment.getEmploymentStatus()) && employment.getEndDate() != null && request.periodEnd().isAfter(employment.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period end cannot be after employment end date");
        }

        if (request.netAmount().compareTo(request.grossAmount()) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Net amount cannot exceed gross amount");
        }

        String currentStatus = record.getPaymentStatus();
        String newStatus = request.paymentStatus();
        if (!currentStatus.equals(newStatus)) {
            boolean valid = false;
            if ("PENDING".equals(currentStatus) && ("PROCESSING".equals(newStatus) || "PAID".equals(newStatus) || "FAILED".equals(newStatus))) valid = true;
            else if ("PROCESSING".equals(currentStatus) && ("PAID".equals(newStatus) || "FAILED".equals(newStatus))) valid = true;
            else if ("FAILED".equals(currentStatus) && "PENDING".equals(newStatus)) valid = true;
            
            if (!valid) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid payment status transition from " + currentStatus + " to " + newStatus);
            }
        }

        record.setPeriodStart(request.periodStart());
        record.setPeriodEnd(request.periodEnd());
        record.setDaysWorked(request.daysWorked());
        record.setHoursWorked(request.hoursWorked());
        record.setGrossAmount(request.grossAmount());
        record.setDeductions(request.deductions() != null ? request.deductions() : java.math.BigDecimal.ZERO);
        record.setNetAmount(request.netAmount());
        record.setPaymentStatus(request.paymentStatus());
        
        if ("PAID".equals(request.paymentStatus())) {
            if (request.paymentDate() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment date is required when status is PAID");
            }
            record.setPaymentDate(request.paymentDate());
        } else {
            record.setPaymentDate(null);
        }

        record = wageRecordRepository.save(record);
        return mapToResponse(record);
    }

    private ContractorWageResponse mapToResponse(WageRecord record) {
        Employment employment = record.getEmployment();
        return new ContractorWageResponse(
                record.getId(),
                employment.getId(),
                employment.getWorker().getId(),
                employment.getWorker().getName(),
                employment.getWorksite() != null ? employment.getWorksite().getId() : null,
                employment.getWorksite() != null ? employment.getWorksite().getName() : null,
                employment.getJob() != null ? employment.getJob().getId() : null,
                employment.getJob() != null ? employment.getJob().getTitle() : null,
                record.getPeriodStart(),
                record.getPeriodEnd(),
                record.getDaysWorked(),
                record.getHoursWorked(),
                record.getGrossAmount(),
                record.getDeductions(),
                record.getNetAmount(),
                record.getPaymentStatus(),
                record.getPaymentDate()
        );
    }
}
