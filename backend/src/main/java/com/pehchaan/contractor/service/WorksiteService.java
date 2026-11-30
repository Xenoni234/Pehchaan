package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.WorksiteCreateRequest;
import com.pehchaan.contractor.dto.WorksiteResponse;
import com.pehchaan.contractor.dto.WorksiteUpdateRequest;
import com.pehchaan.contractor.dto.WorksitesListResponse;
import com.pehchaan.contractor.entity.Worksite;
import com.pehchaan.contractor.repository.WorksiteRepository;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.entity.Contractor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorksiteService {

    private final WorksiteRepository worksiteRepository;
    private final ContractorRepository contractorRepository;

    public WorksiteService(WorksiteRepository worksiteRepository, ContractorRepository contractorRepository) {
        this.worksiteRepository = worksiteRepository;
        this.contractorRepository = contractorRepository;
    }

    private Contractor getContractorByUserId(UUID userId) {
        return contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found"));
    }

    @Transactional(readOnly = true)
    public WorksitesListResponse getMyWorksites(UUID userId) {
        Contractor contractor = getContractorByUserId(userId);
        List<WorksiteResponse> worksites = worksiteRepository.findByContractorIdOrderByNameAsc(contractor.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return new WorksitesListResponse(worksites);
    }

    @Transactional(readOnly = true)
    public WorksiteResponse getMyWorksite(UUID userId, UUID worksiteId) {
        Contractor contractor = getContractorByUserId(userId);
        Worksite worksite = worksiteRepository.findByIdAndContractorId(worksiteId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worksite not found or you don't have access"));
        return mapToResponse(worksite);
    }

    @Transactional
    public WorksiteResponse createMyWorksite(UUID userId, WorksiteCreateRequest request) {
        Contractor contractor = getContractorByUserId(userId);
        
        Worksite worksite = new Worksite();
        worksite.setContractor(contractor);
        worksite.setName(request.name());
        worksite.setCity(request.city());
        worksite.setState(request.state());
        worksite.setLatitude(request.latitude());
        worksite.setLongitude(request.longitude());
        if (request.dailyWage() != null) worksite.setDailyWage(request.dailyWage());
        // status is "ACTIVE" by default
        
        worksiteRepository.saveAndFlush(worksite);
        return mapToResponse(worksite);
    }

    @Transactional
    public WorksiteResponse updateMyWorksite(UUID userId, UUID worksiteId, WorksiteUpdateRequest request) {
        Contractor contractor = getContractorByUserId(userId);
        Worksite worksite = worksiteRepository.findByIdAndContractorId(worksiteId, contractor.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worksite not found or you don't have access"));
        
        worksite.setName(request.name());
        worksite.setCity(request.city());
        worksite.setState(request.state());
        worksite.setLatitude(request.latitude());
        worksite.setLongitude(request.longitude());
        if (request.dailyWage() != null) worksite.setDailyWage(request.dailyWage());
        // id, contractor_id, status remain unchanged
        
        worksiteRepository.saveAndFlush(worksite);
        return mapToResponse(worksite);
    }

    private WorksiteResponse mapToResponse(Worksite worksite) {
        return new WorksiteResponse(
                worksite.getId(),
                worksite.getName(),
                worksite.getCity(),
                worksite.getState(),
                worksite.getStatus(),
                worksite.getLatitude(),
                worksite.getLongitude(),
                worksite.getDailyWage()
        );
    }
}
