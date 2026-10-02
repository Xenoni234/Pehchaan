package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.WorkerAssignmentRequest;
import com.pehchaan.contractor.entity.Job;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.contractor.repository.JobRepository;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.repository.EmploymentRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ContractorWorkforceServiceTest {

    @Mock
    private EmploymentRepository employmentRepository;
    
    @Mock
    private ContractorRepository contractorRepository;
    
    @Mock
    private JobRepository jobRepository;
    
    @Mock
    private WorkerRepository workerRepository;

    @InjectMocks
    private ContractorWorkforceService workforceService;

    @Test
    public void assignWorker_WhenJobNotOwnedByContractor_ShouldThrowNotFound() {
        UUID userId = UUID.randomUUID();
        UUID contractorId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        
        Contractor contractor = new Contractor();
        contractor.setId(contractorId);
        
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        // Job not found for this contractor
        when(jobRepository.findByIdAndContractorId(jobId, contractorId)).thenReturn(Optional.empty());
        
        WorkerAssignmentRequest req = new WorkerAssignmentRequest();
        req.setWorkerId(UUID.randomUUID());
        req.setStartDate(LocalDate.now());
        
        assertThrows(ResponseStatusException.class, () -> workforceService.assignWorker(userId, jobId, req));
    }
    
    @Test
    public void assignWorker_WhenAlreadyActivelyAssigned_ShouldThrowConflict() {
        UUID userId = UUID.randomUUID();
        UUID contractorId = UUID.randomUUID();
        UUID jobId = UUID.randomUUID();
        UUID workerId = UUID.randomUUID();
        
        Contractor contractor = new Contractor();
        contractor.setId(contractorId);
        
        Job job = new Job();
        job.setId(jobId);
        com.pehchaan.contractor.entity.Worksite ws = new com.pehchaan.contractor.entity.Worksite();
        ws.setId(UUID.randomUUID());
        job.setWorksite(ws);
        
        Worker worker = new Worker();
        worker.setId(workerId);
        
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(jobRepository.findByIdAndContractorId(jobId, contractorId)).thenReturn(Optional.of(job));
        when(workerRepository.findById(workerId)).thenReturn(Optional.of(worker));
        
        when(employmentRepository.existsByWorkerIdAndJobIdAndEmploymentStatus(workerId, jobId, "ACTIVE"))
            .thenReturn(true);
            
        WorkerAssignmentRequest req = new WorkerAssignmentRequest();
        req.setWorkerId(workerId);
        req.setStartDate(LocalDate.now());
        
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, 
            () -> workforceService.assignWorker(userId, jobId, req));
            
        assertEquals(409, ex.getStatusCode().value());
    }

    @Test
    public void getEmployment_WhenNotOwned_ShouldThrowNotFound() {
        UUID userId = UUID.randomUUID();
        UUID contractorId = UUID.randomUUID();
        UUID employmentId = UUID.randomUUID();
        
        Contractor contractor = new Contractor();
        contractor.setId(contractorId);
        
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employmentId, contractorId)).thenReturn(Optional.empty());
        
        assertThrows(ResponseStatusException.class, () -> workforceService.getEmployment(userId, employmentId));
    }

    @Test
    public void getAssignedWorkerProfile_WhenNotOwned_ShouldThrowNotFound() {
        UUID userId = UUID.randomUUID();
        UUID contractorId = UUID.randomUUID();
        UUID employmentId = UUID.randomUUID();
        
        Contractor contractor = new Contractor();
        contractor.setId(contractorId);
        
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employmentId, contractorId)).thenReturn(Optional.empty());
        
        assertThrows(ResponseStatusException.class, () -> workforceService.getAssignedWorkerProfile(userId, employmentId));
    }

    @Test
    public void getAssignedWorkerProfile_WhenValid_ShouldReturnProfile() {
        UUID userId = UUID.randomUUID();
        UUID contractorId = UUID.randomUUID();
        UUID employmentId = UUID.randomUUID();
        
        Contractor contractor = new Contractor();
        contractor.setId(contractorId);
        
        Worker worker = new Worker();
        worker.setId(UUID.randomUUID());
        worker.setName("Test Worker");
        worker.setGender("Male");
        
        Employment employment = new Employment();
        employment.setId(employmentId);
        employment.setWorker(worker);
        
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findByIdAndContractorId(employmentId, contractorId)).thenReturn(Optional.of(employment));
        
        var response = workforceService.getAssignedWorkerProfile(userId, employmentId);
        assertNotNull(response);
        assertEquals("Test Worker", response.getName());
        assertEquals("Male", response.getGender());
    }

}
