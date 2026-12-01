package com.pehchaan.contractor.service;

import com.pehchaan.attendance.entity.Attendance;
import com.pehchaan.attendance.repository.AttendanceRepository;
import com.pehchaan.contractor.dto.ContractorAttendanceCreateRequest;
import com.pehchaan.contractor.dto.ContractorAttendanceResponse;
import com.pehchaan.contractor.dto.ContractorAttendanceUpdateRequest;
import com.pehchaan.employment.entity.Contractor;
import com.pehchaan.employment.entity.Employment;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.employment.repository.EmploymentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class ContractorAttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final ContractorRepository contractorRepository;
    private final EmploymentRepository employmentRepository;

    public ContractorAttendanceService(AttendanceRepository attendanceRepository,
                                       ContractorRepository contractorRepository,
                                       EmploymentRepository employmentRepository) {
        this.attendanceRepository = attendanceRepository;
        this.contractorRepository = contractorRepository;
        this.employmentRepository = employmentRepository;
    }

    @Transactional(readOnly = true)
    public List<ContractorAttendanceResponse> getAttendance(UUID userId, UUID employmentId, LocalDate date) {
        Contractor contractor = getContractorOrThrow(userId);
        
        List<Attendance> attendances;
        if (employmentId != null && date != null) {
            attendances = attendanceRepository.findByEmploymentContractorIdAndEmploymentIdAndAttendanceDateOrderByAttendanceDateDesc(contractor.getId(), employmentId, date);
        } else if (employmentId != null) {
            attendances = attendanceRepository.findByEmploymentContractorIdAndEmploymentIdOrderByAttendanceDateDesc(contractor.getId(), employmentId);
        } else if (date != null) {
            attendances = attendanceRepository.findByEmploymentContractorIdAndAttendanceDateOrderByAttendanceDateDesc(contractor.getId(), date);
        } else {
            attendances = attendanceRepository.findByEmploymentContractorIdOrderByAttendanceDateDesc(contractor.getId());
        }

        return attendances.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public ContractorAttendanceResponse createAttendance(UUID userId, ContractorAttendanceCreateRequest request) {
        Contractor contractor = getContractorOrThrow(userId);
        
        Employment employment = employmentRepository.findById(request.employmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"));
                
        if (!employment.getContractor().getId().equals(contractor.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Employment not found"); // Safe not-found
        }
        
        if (request.attendanceDate().isBefore(employment.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attendance date cannot be before employment start date");
        }

        if ("COMPLETED".equals(employment.getEmploymentStatus()) && employment.getEndDate() != null && request.attendanceDate().isAfter(employment.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attendance date cannot be after employment end date");
        }
        
        if (attendanceRepository.existsByEmploymentIdAndAttendanceDate(employment.getId(), request.attendanceDate())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Attendance already recorded for this date");
        }
        
        Attendance attendance = new Attendance(
                employment,
                request.attendanceDate(),
                request.checkIn(),
                request.checkOut(),
                request.hoursWorked(),
                request.status()
        );
        
        attendance = attendanceRepository.save(attendance);
        return mapToResponse(attendance);
    }

    @Transactional
    public ContractorAttendanceResponse updateAttendance(UUID userId, UUID attendanceId, ContractorAttendanceUpdateRequest request) {
        Contractor contractor = getContractorOrThrow(userId);
        
        Attendance attendance = attendanceRepository.findById(attendanceId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance not found"));
                
        if (!attendance.getEmployment().getContractor().getId().equals(contractor.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance not found"); // Safe not-found
        }

        Employment employment = attendance.getEmployment();
        
        if (request.attendanceDate().isBefore(employment.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attendance date cannot be before employment start date");
        }

        if ("COMPLETED".equals(employment.getEmploymentStatus()) && employment.getEndDate() != null && request.attendanceDate().isAfter(employment.getEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Attendance date cannot be after employment end date");
        }
        
        if (!attendance.getAttendanceDate().equals(request.attendanceDate())) {
            if (attendanceRepository.existsByEmploymentIdAndAttendanceDateAndIdNot(employment.getId(), request.attendanceDate(), attendance.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Attendance already recorded for this date");
            }
        }
        
        attendance.setAttendanceDate(request.attendanceDate());
        attendance.setCheckIn(request.checkIn());
        attendance.setCheckOut(request.checkOut());
        attendance.setHoursWorked(request.hoursWorked());
        attendance.setStatus(request.status());
        
        attendance = attendanceRepository.save(attendance);
        return mapToResponse(attendance);
    }

    private Contractor getContractorOrThrow(UUID userId) {
        return contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not a contractor"));
    }

    private ContractorAttendanceResponse mapToResponse(Attendance a) {
        return new ContractorAttendanceResponse(
                a.getId(),
                a.getEmployment().getId(),
                a.getEmployment().getWorker().getId(),
                a.getEmployment().getWorker().getName(),
                a.getEmployment().getWorksite().getId(),
                a.getEmployment().getWorksite().getName(),
                a.getEmployment().getJob() != null ? a.getEmployment().getJob().getId() : null,
                a.getEmployment().getJob() != null ? a.getEmployment().getJob().getTitle() : a.getEmployment().getRoleTitle(),
                a.getAttendanceDate(),
                a.getCheckIn(),
                a.getCheckOut(),
                a.getHoursWorked(),
                a.getStatus(),
                a.getDistanceMeters(),
                a.getApprovedAt(),
                a.getMarkedVia()
        );
    }
}
