package com.pehchaan.worker.service;

import com.pehchaan.worker.dto.WorkerProfileDto;
import com.pehchaan.worker.dto.WorkerProfileUpdateRequest;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

public class WorkerServiceTest {

    @Mock
    private WorkerRepository workerRepository;

    @InjectMocks
    private WorkerService workerService;

    private UUID userId;
    private Worker worker;

    @BeforeEach
    public void setUp() {
        MockitoAnnotations.openMocks(this);
        userId = UUID.randomUUID();
        worker = new Worker();
        worker.setId(UUID.randomUUID());
        worker.setUserId(userId);
        worker.setPehchaanId("ORIGINAL-PEHCHAAN");
        worker.setName("Original Name");
    }

    @Test
    public void updateWorkerProfile_UpdatesOnlyPermittedFields() {
        when(workerRepository.findByUserId(userId)).thenReturn(Optional.of(worker));
        when(workerRepository.saveAndFlush(any(Worker.class))).thenAnswer(i -> i.getArguments()[0]);

        WorkerProfileUpdateRequest request = new WorkerProfileUpdateRequest();
        request.setName("New Name");
        request.setPhone("1234567890");

        WorkerProfileDto result = workerService.updateWorkerProfile(userId, request);

        // Ensure permitted fields are updated
        assertEquals("New Name", result.getName());
        assertEquals("1234567890", result.getPhone());
        
        // Ensure immutable fields were NOT changed in the entity by the service logic
        assertEquals("ORIGINAL-PEHCHAAN", result.getPehchaanId());
        
        verify(workerRepository, times(1)).saveAndFlush(worker);
    }

    @Test
    public void updateWorkerProfile_DuplicatePhone_ThrowsConflict() {
        when(workerRepository.findByUserId(userId)).thenReturn(Optional.of(worker));
        when(workerRepository.saveAndFlush(any(Worker.class))).thenThrow(new DataIntegrityViolationException("duplicate key"));

        WorkerProfileUpdateRequest request = new WorkerProfileUpdateRequest();
        request.setName("New Name");
        request.setPhone("9999999999");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class, () -> {
            workerService.updateWorkerProfile(userId, request);
        });

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals("Phone number is already associated with another account.", exception.getReason());
    }
}
