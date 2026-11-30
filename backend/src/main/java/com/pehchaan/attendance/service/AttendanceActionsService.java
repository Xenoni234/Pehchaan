package com.pehchaan.attendance.service;

import com.pehchaan.attendance.entity.Attendance;
import com.pehchaan.attendance.repository.AttendanceRepository;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.UUID;

/** Worker check-out and contractor approval of GPS check-ins. */
@Service
public class AttendanceActionsService {

    private final AttendanceRepository attendanceRepository;
    private final WorkerRepository workerRepository;
    private final ContractorRepository contractorRepository;

    public AttendanceActionsService(AttendanceRepository attendanceRepository, WorkerRepository workerRepository,
                                    ContractorRepository contractorRepository) {
        this.attendanceRepository = attendanceRepository;
        this.workerRepository = workerRepository;
        this.contractorRepository = contractorRepository;
    }

    @Transactional
    public Attendance checkOut(UUID userId, UUID attendanceId) {
        var worker = workerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));
        Attendance a = attendanceRepository.findById(attendanceId)
                .filter(x -> x.getEmployment().getWorker().getId().equals(worker.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance record not found"));
        if (a.getCheckIn() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You haven't checked in for this day");
        }
        if (a.getCheckOut() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already checked out");
        }
        OffsetDateTime now = OffsetDateTime.now();
        a.setCheckOut(now);
        long minutes = Math.max(0, Duration.between(a.getCheckIn(), now).toMinutes());
        a.setHoursWorked(BigDecimal.valueOf(Math.min(minutes, 24 * 60)).divide(BigDecimal.valueOf(60), 2, RoundingMode.HALF_UP));
        return attendanceRepository.saveAndFlush(a);
    }

    @Transactional
    public Attendance approve(UUID userId, UUID attendanceId) {
        var contractor = contractorRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not a contractor"));
        Attendance a = attendanceRepository.findById(attendanceId)
                .filter(x -> x.getEmployment().getContractor().getId().equals(contractor.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attendance record not found"));
        if (a.getApprovedAt() == null) {
            a.setApprovedAt(OffsetDateTime.now());
            a.setApprovedBy(userId);
            attendanceRepository.saveAndFlush(a);
        }
        return a;
    }
}
