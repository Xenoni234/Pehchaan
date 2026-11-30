package com.pehchaan.worker.service;

import com.pehchaan.worker.dto.WorkerProfileDto;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.UUID;
import com.pehchaan.worker.dto.WorkerProfileUpdateRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.dao.DataIntegrityViolationException;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;

    public WorkerService(WorkerRepository workerRepository) {
        this.workerRepository = workerRepository;
    }

    public WorkerProfileDto getWorkerProfile(UUID userId) {
        Worker worker = workerRepository.findByUserId(userId)
            .orElseThrow(() -> new com.pehchaan.worker.exception.WorkerNotFoundException("Worker profile not found for user"));
            
        return mapToDto(worker);
    }
    
    @Transactional
    public WorkerProfileDto updateWorkerProfile(UUID userId, WorkerProfileUpdateRequest request) {
        Worker worker = workerRepository.findByUserId(userId)
            .orElseThrow(() -> new com.pehchaan.worker.exception.WorkerNotFoundException("Worker profile not found for user"));
            
        worker.setName(request.getName());
        worker.setDob(request.getDob());
        worker.setGender(request.getGender());
        worker.setPhone(request.getPhone());
        worker.setEmail(request.getEmail());
        worker.setAddress(request.getAddress());
        worker.setCity(request.getCity());
        worker.setState(request.getState());
        worker.setPostal(request.getPostal());
        
        
        try {
            worker = workerRepository.saveAndFlush(worker);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Phone number is already associated with another account.", e);
        }
        
        return mapToDto(worker);
    }
    
    @Transactional
    public WorkerProfileDto updateEmergencyContact(UUID userId, com.pehchaan.worker.dto.EmergencyContactRequest request) {
        Worker worker = workerRepository.findByUserId(userId)
            .orElseThrow(() -> new com.pehchaan.worker.exception.WorkerNotFoundException("Worker profile not found for user"));
        worker.setEmergencyName(request.name().trim());
        worker.setEmergencyPhone(request.phone().replaceAll("[\\s-]", ""));
        worker.setEmergencyRelationship(request.relationship());
        return mapToDto(workerRepository.saveAndFlush(worker));
    }

    private WorkerProfileDto mapToDto(Worker worker) {
        WorkerProfileDto dto = new WorkerProfileDto();
        dto.setId(worker.getId());
        dto.setPehchaanId(worker.getPehchaanId());
        dto.setName(worker.getName());
        dto.setDob(worker.getDob());
        dto.setGender(worker.getGender());
        dto.setPhone(worker.getPhone());
        dto.setEmail(worker.getEmail());
        dto.setAddress(worker.getAddress());
        dto.setCity(worker.getCity());
        dto.setState(worker.getState());
        dto.setPostal(worker.getPostal());
        dto.setVerificationStatus(worker.getVerificationStatus() != null ? worker.getVerificationStatus() : "VERIFIED");
        dto.setCategory(worker.getCategory());
        dto.setEmergencyName(worker.getEmergencyName());
        dto.setEmergencyPhone(worker.getEmergencyPhone());
        dto.setEmergencyRelationship(worker.getEmergencyRelationship());
        return dto;
    }
}
