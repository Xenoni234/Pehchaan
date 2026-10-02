package com.pehchaan.contractor.service;

import com.pehchaan.contractor.dto.ContractorProfileDto;
import com.pehchaan.contractor.dto.ContractorProfileUpdateRequest;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.entity.Contractor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.UUID;

@Service
public class ContractorService {
    
    private final ContractorRepository contractorRepository;

    public ContractorService(ContractorRepository contractorRepository) {
        this.contractorRepository = contractorRepository;
    }

    @Transactional(readOnly = true)
    public ContractorProfileDto getOwnProfile(UUID userId) {
        Contractor contractor = contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found"));
        
        return new ContractorProfileDto(
                contractor.getId(),
                contractor.getCompanyName(),
                contractor.getCreatedAt()
        );
    }

    @Transactional
    public ContractorProfileDto updateOwnProfile(UUID userId, ContractorProfileUpdateRequest request) {
        Contractor contractor = contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Contractor profile not found"));
        
        contractor.setCompanyName(request.companyName());
        contractorRepository.saveAndFlush(contractor);
        
        return new ContractorProfileDto(
                contractor.getId(),
                contractor.getCompanyName(),
                contractor.getCreatedAt()
        );
    }
}
