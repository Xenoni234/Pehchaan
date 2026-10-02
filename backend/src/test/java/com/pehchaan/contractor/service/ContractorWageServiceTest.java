package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.ContractorWageCreateRequest;
import com.pehchaan.contractor.dto.ContractorWageResponse;
import com.pehchaan.contractor.dto.ContractorWageUpdateRequest;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.entity.Job;
import com.pehchaan.employment.entity.Worksite;
import com.pehchaan.employment.repository.EmploymentRepository;
import com.pehchaan.wage.entity.WageRecord;
import com.pehchaan.wage.repository.WageRecordRepository;
import com.pehchaan.worker.entity.Worker;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ContractorWageServiceTest {

    @Mock
    private WageRecordRepository wageRecordRepository;

    @Mock
    private ContractorRepository contractorRepository;

    @Mock
    private EmploymentRepository employmentRepository;

    @InjectMocks
    private ContractorWageService contractorWageService;

    private UUID userId;
    private Contractor contractor;
    private Employment employment;
    private WageRecord wageRecord;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        userId = UUID.randomUUID();
        
        contractor = new Contractor();
        contractor.setId(UUID.randomUUID());
        contractor.setUserId(userId);

        Worker worker = new Worker();
        worker.setId(UUID.randomUUID());
        worker.setName("Test Worker");

        Worksite worksite = new Worksite();
        worksite.setId(UUID.randomUUID());
        worksite.setName("Test Worksite");

        Job job = new Job();
        job.setId(UUID.randomUUID());
        job.setTitle("Test Job");
        job.setContractor(contractor);

        employment = new Employment();
        employment.setId(UUID.randomUUID());
        employment.setWorker(worker);
        employment.setContractor(contractor);
        employment.setJob(job);
        employment.setWorksite(worksite);
        employment.setEmploymentStatus("ACTIVE");
        employment.setStartDate(LocalDate.now().minusDays(30));

        wageRecord = new WageRecord();
        wageRecord.setId(UUID.randomUUID());
        wageRecord.setEmployment(employment);
        wageRecord.setPeriodStart(LocalDate.now().minusDays(15));
        wageRecord.setPeriodEnd(LocalDate.now().minusDays(10));
        wageRecord.setPaymentStatus("PENDING");
    }

    @Test
    void createWage_ValidRequest_ReturnsCreated() {
        ContractorWageCreateRequest req = new ContractorWageCreateRequest(
                employment.getId(), LocalDate.now().minusDays(15), LocalDate.now().minusDays(10), 5, new BigDecimal("40"), new BigDecimal("100"), BigDecimal.ZERO, new BigDecimal("100")
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employment.getId(), contractor.getId())).thenReturn(Optional.of(employment));
        when(wageRecordRepository.save(any(WageRecord.class))).thenReturn(wageRecord);

        ContractorWageResponse result = contractorWageService.createWage(userId, req);
        assertNotNull(result);
    }

    @Test
    void createWage_BeforeEmploymentStart_ThrowsBadRequest() {
        ContractorWageCreateRequest req = new ContractorWageCreateRequest(
                employment.getId(), LocalDate.now().minusDays(31), LocalDate.now().minusDays(10), 5, new BigDecimal("40"), new BigDecimal("100"), BigDecimal.ZERO, new BigDecimal("100")
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employment.getId(), contractor.getId())).thenReturn(Optional.of(employment));

        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorWageService.createWage(userId, req));
        assertEquals("400 BAD_REQUEST \"Period start cannot be before employment start date\"", e.getMessage());
    }

    @Test
    void createWage_Completed_AfterEmploymentEnd_ThrowsBadRequest() {
        employment.setEmploymentStatus("COMPLETED");
        employment.setEndDate(LocalDate.now().minusDays(10));
        ContractorWageCreateRequest req = new ContractorWageCreateRequest(
                employment.getId(), LocalDate.now().minusDays(15), LocalDate.now().minusDays(9), 5, new BigDecimal("40"), new BigDecimal("100"), BigDecimal.ZERO, new BigDecimal("100")
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employment.getId(), contractor.getId())).thenReturn(Optional.of(employment));

        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorWageService.createWage(userId, req));
        assertEquals("400 BAD_REQUEST \"Period end cannot be after employment end date\"", e.getMessage());
    }

    @Test
    void updateWage_BeforeEmploymentStart_ThrowsBadRequest() {
        ContractorWageUpdateRequest req = new ContractorWageUpdateRequest(
                LocalDate.now().minusDays(31), LocalDate.now().minusDays(10), 5, new BigDecimal("40"), new BigDecimal("100"), BigDecimal.ZERO, new BigDecimal("100"), "PENDING", null
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(wageRecordRepository.findByIdAndEmploymentContractorId(wageRecord.getId(), contractor.getId())).thenReturn(Optional.of(wageRecord));

        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorWageService.updateWage(userId, wageRecord.getId(), req));
        assertEquals("400 BAD_REQUEST \"Period start cannot be before employment start date\"", e.getMessage());
    }
}
