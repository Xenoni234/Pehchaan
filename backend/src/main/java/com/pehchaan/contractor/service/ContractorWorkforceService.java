package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.*;
import com.pehchaan.contractor.entity.Job;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.contractor.repository.JobRepository;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.entity.Worksite;
import com.pehchaan.employment.repository.EmploymentRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ContractorWorkforceService {

    private final EmploymentRepository employmentRepository;
    private final ContractorRepository contractorRepository;
    private final JobRepository jobRepository;
    private final WorkerRepository workerRepository;

    public ContractorWorkforceService(
            EmploymentRepository employmentRepository,
            ContractorRepository contractorRepository,
            JobRepository jobRepository,
            WorkerRepository workerRepository) {
        this.employmentRepository = employmentRepository;
        this.contractorRepository = contractorRepository;
        this.jobRepository = jobRepository;
        this.workerRepository = workerRepository;
    }

    private Contractor getContractorByUserId(UUID userId) {
        // We use the contractor entity from employment bounded context 
        // to map to the employment table.
        // Wait, the ContractorRepository we have returns com.pehchaan.employment.entity.Contractor
        // We can just use it.
        return contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found"));
    }

    public WorkforceListResponse getWorkforce(UUID userId) {
        Contractor contractor = getContractorByUserId(userId);
        List<Employment> employments = employmentRepository.findByContractorIdOrderByStartDateDesc(contractor.getId());
        
        List<WorkforceResponse> responses = employments.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
                
        return new WorkforceListResponse(responses);
    }

    public WorkforceResponse getEmployment(UUID userId, UUID employmentId) {
        Contractor contractor = getContractorByUserId(userId);
        Employment employment = employmentRepository.findByIdAndContractorId(employmentId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"));
                
        return mapToResponse(employment);
    }

    public AssignedWorkerProfileResponse getAssignedWorkerProfile(UUID userId, UUID employmentId) {
        Contractor contractor = getContractorByUserId(userId);
        Employment employment = employmentRepository.findByIdAndContractorId(employmentId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"));

        Worker worker = employment.getWorker();
        if (worker == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not assigned to this employment");
        }

        AssignedWorkerProfileResponse response = new AssignedWorkerProfileResponse();
        response.setWorkerId(worker.getId());
        response.setPehchaanId(worker.getPehchaanId());
        response.setName(worker.getName());
        response.setPhone(worker.getPhone());
        response.setGender(worker.getGender());
        response.setCity(worker.getCity());
        response.setState(worker.getState());

        return response;
    }


    @Transactional
    public WorkforceResponse assignWorker(UUID userId, UUID jobId, WorkerAssignmentRequest request) {
        Contractor contractor = getContractorByUserId(userId);
        
        Job job = jobRepository.findByIdAndContractorId(jobId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
                
        Worker worker = workerRepository.findById(request.getWorkerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));
                
        // Check for duplicate active assignment
        if (employmentRepository.existsByWorkerIdAndJobIdAndEmploymentStatus(worker.getId(), job.getId(), "ACTIVE")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Worker is already actively assigned to this job");
        }
        
        // Also check if startDate > job endDate, but Job entity from contractor side has it
        if (job.getEndDate() != null && request.getStartDate().isAfter(job.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date cannot be after job end date");
        }

        // We need to map com.pehchaan.contractor.entity.Job to com.pehchaan.employment.entity.Job 
        // Wait, the Employment entity requires com.pehchaan.employment.entity.Job and Worksite
        // Let's create dummy proxies or fetch them if needed.
        com.pehchaan.employment.entity.Job empJob = new com.pehchaan.employment.entity.Job();
        empJob.setId(job.getId());
        empJob.setTitle(job.getTitle());
        
        com.pehchaan.employment.entity.Worksite empWorksite = new com.pehchaan.employment.entity.Worksite();
        empWorksite.setId(job.getWorksite().getId());
        empWorksite.setName(job.getWorksite().getName());

        Employment employment = new Employment();
        employment.setWorker(worker);
        employment.setContractor(contractor);
        employment.setWorksite(empWorksite);
        employment.setJob(empJob);
        employment.setRoleTitle(job.getTitle());
        employment.setStartDate(request.getStartDate());
        employment.setWage(request.getWage());
        employment.setEmploymentStatus("ACTIVE");
        employment.setVerificationStatus("VERIFIED"); // Self assigned by contractor

        Employment saved = employmentRepository.save(employment);
        
        return mapToResponse(saved);
    }

    @Transactional
    public WorkforceResponse endEmployment(UUID userId, UUID employmentId, EndEmploymentRequest request) {
        Contractor contractor = getContractorByUserId(userId);
        
        Employment employment = employmentRepository.findByIdAndContractorId(employmentId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"));
                
        if (!"ACTIVE".equals(employment.getEmploymentStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Employment is not active");
        }
        
        if (request.getEndDate().isBefore(employment.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date cannot be before start date");
        }
        
        employment.setEndDate(request.getEndDate());
        employment.setEmploymentStatus("COMPLETED");
        
        Employment saved = employmentRepository.save(employment);
        return mapToResponse(saved);
    }
    
    public AvailableWorkersListResponse getAvailableWorkers(UUID userId) {
        // Just verify contractor exists
        getContractorByUserId(userId);
        
        // Return all workers for now, in a real app this would be filtered/paginated
        List<Worker> workers = workerRepository.findAll();
        List<AvailableWorkerResponse> responses = workers.stream().map(w -> {
            AvailableWorkerResponse r = new AvailableWorkerResponse();
            r.setWorkerId(w.getId());
            r.setPehchaanId(w.getPehchaanId());
            r.setName(w.getName());
            return r;
        }).collect(Collectors.toList());
        
        return new AvailableWorkersListResponse(responses);
    }

    private WorkforceResponse mapToResponse(Employment employment) {
        WorkforceResponse response = new WorkforceResponse();
        response.setEmploymentId(employment.getId());
        
        if (employment.getWorker() != null) {
            response.setWorkerId(employment.getWorker().getId());
            response.setPehchaanId(employment.getWorker().getPehchaanId());
            response.setWorkerName(employment.getWorker().getName());
            response.setWorkerPhone(employment.getWorker().getPhone());
        }
        
        if (employment.getJob() != null) {
            response.setJobId(employment.getJob().getId());
            response.setJobTitle(employment.getRoleTitle());
        }
        
        if (employment.getWorksite() != null) {
            response.setWorksiteId(employment.getWorksite().getId());
            response.setWorksiteName(employment.getWorksite().getName()); // Assuming this will be lazy loaded or available
        }
        
        response.setStartDate(employment.getStartDate());
        response.setEndDate(employment.getEndDate());
        response.setWage(employment.getWage());
        response.setStatus(employment.getEmploymentStatus());
        
        return response;
    }
}
