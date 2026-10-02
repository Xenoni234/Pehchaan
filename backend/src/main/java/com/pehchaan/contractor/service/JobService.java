package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.JobCreateRequest;
import com.pehchaan.contractor.dto.JobResponse;
import com.pehchaan.contractor.dto.JobUpdateRequest;
import com.pehchaan.contractor.dto.JobsListResponse;
import com.pehchaan.contractor.entity.Job;
import com.pehchaan.contractor.entity.Worksite;
import com.pehchaan.contractor.repository.JobRepository;
import com.pehchaan.contractor.repository.WorksiteRepository;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.contractor.repository.ContractorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class JobService {

    private final JobRepository jobRepository;
    private final WorksiteRepository worksiteRepository;
    private final ContractorRepository contractorRepository;

    public JobService(JobRepository jobRepository, WorksiteRepository worksiteRepository, ContractorRepository contractorRepository) {
        this.jobRepository = jobRepository;
        this.worksiteRepository = worksiteRepository;
        this.contractorRepository = contractorRepository;
    }

    private Contractor getContractorByUserId(UUID userId) {
        return contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found"));
    }

    private Worksite getWorksiteIfOwnedByContractor(UUID worksiteId, UUID contractorId) {
        return worksiteRepository.findByIdAndContractorId(worksiteId, contractorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worksite not found"));
    }

    @Transactional(readOnly = true)
    public JobsListResponse getMyJobs(UUID userId) {
        Contractor contractor = getContractorByUserId(userId);
        List<JobResponse> responses = jobRepository.findByContractorIdOrderByStartDateDesc(contractor.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return new JobsListResponse(responses);
    }

    @Transactional(readOnly = true)
    public JobResponse getMyJob(UUID userId, UUID jobId) {
        Contractor contractor = getContractorByUserId(userId);
        Job job = jobRepository.findByIdAndContractorId(jobId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
        return mapToResponse(job);
    }

    @Transactional
    public JobResponse createMyJob(UUID userId, JobCreateRequest request) {
        Contractor contractor = getContractorByUserId(userId);

        if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date cannot be after end date");
        }

        Worksite worksite = getWorksiteIfOwnedByContractor(request.getWorksiteId(), contractor.getId());

        Job job = new Job();
        job.setContractor(contractor);
        job.setWorksite(worksite);
        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setEmploymentType(request.getEmploymentType());
        job.setWageType(request.getWageType());
        job.setWageAmount(request.getWageAmount());
        job.setStatus("OPEN");
        job.setStartDate(request.getStartDate());
        job.setEndDate(request.getEndDate());

        job = jobRepository.saveAndFlush(job);
        return mapToResponse(job);
    }

    @Transactional
    public JobResponse updateMyJob(UUID userId, UUID jobId, JobUpdateRequest request) {
        Contractor contractor = getContractorByUserId(userId);

        if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date cannot be after end date");
        }

        Job job = jobRepository.findByIdAndContractorId(jobId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));

        if (!job.getWorksite().getId().equals(request.getWorksiteId())) {
            Worksite worksite = getWorksiteIfOwnedByContractor(request.getWorksiteId(), contractor.getId());
            job.setWorksite(worksite);
        }

        job.setTitle(request.getTitle());
        job.setDescription(request.getDescription());
        job.setEmploymentType(request.getEmploymentType());
        job.setWageType(request.getWageType());
        job.setWageAmount(request.getWageAmount());
        job.setStartDate(request.getStartDate());
        job.setEndDate(request.getEndDate());

        job = jobRepository.saveAndFlush(job);
        return mapToResponse(job);
    }

    private JobResponse mapToResponse(Job job) {
        JobResponse response = new JobResponse();
        response.setId(job.getId());
        if (job.getWorksite() != null) {
            response.setWorksiteId(job.getWorksite().getId());
            response.setWorksiteName(job.getWorksite().getName());
        }
        response.setTitle(job.getTitle());
        response.setDescription(job.getDescription());
        response.setEmploymentType(job.getEmploymentType());
        response.setWageType(job.getWageType());
        response.setWageAmount(job.getWageAmount());
        response.setStatus(job.getStatus());
        response.setStartDate(job.getStartDate());
        response.setEndDate(job.getEndDate());
        return response;
    }
}
