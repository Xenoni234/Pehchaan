package com.pehchaan.contractor.service;

import com.pehchaan.attendance.entity.Attendance;
import com.pehchaan.attendance.repository.AttendanceRepository;
import com.pehchaan.contractor.dto.ContractorAttendanceCreateRequest;
import com.pehchaan.contractor.dto.ContractorAttendanceResponse;
import com.pehchaan.contractor.dto.ContractorAttendanceUpdateRequest;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.employment.entity.Job;
import com.pehchaan.employment.entity.Worksite;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.repository.EmploymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ContractorAttendanceServiceTest {

    @Mock
    private AttendanceRepository attendanceRepository;

    @Mock
    private ContractorRepository contractorRepository;

    @Mock
    private EmploymentRepository employmentRepository;

    @InjectMocks
    private ContractorAttendanceService contractorAttendanceService;

    private UUID userId;
    private Contractor contractor;
    private Employment employment;
    private Worker worker;
    private Job job;
    private Worksite worksite;
    private Attendance attendance;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);

        userId = UUID.randomUUID();
        
        contractor = new Contractor();
        contractor.setId(UUID.randomUUID());
        contractor.setUserId(userId);

        worker = new Worker();
        worker.setId(UUID.randomUUID());
        worker.setName("Test Worker");

        worksite = new Worksite();
        worksite.setId(UUID.randomUUID());
        worksite.setName("Test Worksite");

        job = new Job();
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

        attendance = new Attendance(
                employment,
                LocalDate.now(),
                null,
                null,
                new BigDecimal("8.00"),
                "PRESENT"
        );
        attendance.setId(UUID.randomUUID());
    }

    @Test
    void getAttendance_ReturnsList() {
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(attendanceRepository.findByEmploymentContractorIdOrderByAttendanceDateDesc(contractor.getId()))
                .thenReturn(List.of(attendance));

        List<ContractorAttendanceResponse> result = contractorAttendanceService.getAttendance(userId, null, null);

        assertEquals(1, result.size());
        assertEquals(attendance.getId(), result.get(0).id());
    }

    @Test
    void createAttendance_Valid_ReturnsCreated() {
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now(), null, null, new BigDecimal("8.0"), "PRESENT"
        );

        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));
        when(attendanceRepository.existsByEmploymentIdAndAttendanceDate(employment.getId(), req.attendanceDate()))
                .thenReturn(false);
        when(attendanceRepository.save(any(Attendance.class))).thenReturn(attendance);

        ContractorAttendanceResponse result = contractorAttendanceService.createAttendance(userId, req);

        assertNotNull(result);
        assertEquals("PRESENT", result.status());
    }

    @Test
    void createAttendance_WrongContractor_ThrowsNotFound() {
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now(), null, null, new BigDecimal("8.0"), "PRESENT"
        );

        Contractor otherContractor = new Contractor();
        otherContractor.setId(UUID.randomUUID());

        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(otherContractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));

        assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.createAttendance(userId, req));
    }

    @Test
    void createAttendance_Duplicate_ThrowsConflict() {
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now(), null, null, new BigDecimal("8.0"), "PRESENT"
        );

        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));
        when(attendanceRepository.existsByEmploymentIdAndAttendanceDate(employment.getId(), req.attendanceDate()))
                .thenReturn(true);

        assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.createAttendance(userId, req));
    }

    @Test
    void updateAttendance_Valid_ReturnsUpdated() {
        ContractorAttendanceUpdateRequest req = new ContractorAttendanceUpdateRequest(
                LocalDate.now(), null, null, new BigDecimal("8.0"), "ABSENT"
        );

        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(attendanceRepository.findById(attendance.getId())).thenReturn(Optional.of(attendance));
        when(attendanceRepository.save(any(Attendance.class))).thenReturn(attendance);

        ContractorAttendanceResponse result = contractorAttendanceService.updateAttendance(userId, attendance.getId(), req);

        assertNotNull(result);
        assertEquals("ABSENT", attendance.getStatus());
    }

    @Test
    void updateAttendance_WrongContractor_ThrowsNotFound() {
        ContractorAttendanceUpdateRequest req = new ContractorAttendanceUpdateRequest(
                LocalDate.now(), null, null, new BigDecimal("8.0"), "ABSENT"
        );

        Contractor otherContractor = new Contractor();
        otherContractor.setId(UUID.randomUUID());

        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(otherContractor));
        when(attendanceRepository.findById(attendance.getId())).thenReturn(Optional.of(attendance));

        assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.updateAttendance(userId, attendance.getId(), req));
    }

    @Test
    void createAttendance_BeforeEmploymentStart_ThrowsBadRequest() {
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now().minusDays(31), null, null, new BigDecimal("8.0"), "PRESENT"
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.createAttendance(userId, req));
        assertEquals("400 BAD_REQUEST \"Attendance date cannot be before employment start date\"", e.getMessage());
    }

    @Test
    void createAttendance_Completed_AfterEmploymentEnd_ThrowsBadRequest() {
        employment.setEmploymentStatus("COMPLETED");
        employment.setEndDate(LocalDate.now().minusDays(10));
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now().minusDays(9), null, null, new BigDecimal("8.0"), "PRESENT"
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));
        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.createAttendance(userId, req));
        assertEquals("400 BAD_REQUEST \"Attendance date cannot be after employment end date\"", e.getMessage());
    }

    @Test
    void createAttendance_Completed_Valid_ReturnsCreated() {
        employment.setEmploymentStatus("COMPLETED");
        employment.setEndDate(LocalDate.now().minusDays(10));
        ContractorAttendanceCreateRequest req = new ContractorAttendanceCreateRequest(
                employment.getId(), LocalDate.now().minusDays(15), null, null, new BigDecimal("8.0"), "PRESENT"
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(employmentRepository.findById(employment.getId())).thenReturn(Optional.of(employment));
        when(attendanceRepository.existsByEmploymentIdAndAttendanceDate(employment.getId(), req.attendanceDate()))
                .thenReturn(false);
        when(attendanceRepository.save(any(Attendance.class))).thenReturn(attendance);

        ContractorAttendanceResponse result = contractorAttendanceService.createAttendance(userId, req);

        assertNotNull(result);
    }
    
    @Test
    void updateAttendance_BeforeEmploymentStart_ThrowsBadRequest() {
        ContractorAttendanceUpdateRequest req = new ContractorAttendanceUpdateRequest(
                LocalDate.now().minusDays(31), null, null, new BigDecimal("8.0"), "ABSENT"
        );
        when(contractorRepository.findByUserId(userId)).thenReturn(Optional.of(contractor));
        when(attendanceRepository.findById(attendance.getId())).thenReturn(Optional.of(attendance));

        ResponseStatusException e = assertThrows(ResponseStatusException.class, () -> contractorAttendanceService.updateAttendance(userId, attendance.getId(), req));
        assertEquals("400 BAD_REQUEST \"Attendance date cannot be before employment start date\"", e.getMessage());
    }
}
