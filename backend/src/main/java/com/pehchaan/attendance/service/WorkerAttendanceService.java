package com.pehchaan.attendance.service;

import com.pehchaan.attendance.dto.AttendanceListResponse;
import com.pehchaan.attendance.dto.AttendanceResponse;
import com.pehchaan.attendance.repository.AttendanceRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.exception.WorkerNotFoundException;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkerAttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final WorkerRepository workerRepository;

    public WorkerAttendanceService(AttendanceRepository attendanceRepository, WorkerRepository workerRepository) {
        this.attendanceRepository = attendanceRepository;
        this.workerRepository = workerRepository;
    }

    public AttendanceListResponse getMyAttendance(String auth0UserId) {
        Worker worker = workerRepository.findByUserId(UUID.fromString(auth0UserId))
                .orElseThrow(() -> new WorkerNotFoundException("Worker not found for user: " + auth0UserId));

        List<AttendanceResponse> attendanceList = attendanceRepository.findByEmploymentWorkerIdOrderByAttendanceDateDesc(worker.getId())
                .stream()
                .map(a -> new AttendanceResponse(
                        a.getId(),
                        a.getAttendanceDate(),
                        a.getCheckIn(),
                        a.getCheckOut(),
                        a.getHoursWorked(),
                        a.getStatus(),
                        a.getEmployment().getWorksite().getName(),
                        a.getDistanceMeters(),
                        a.getApprovedAt()
                ))
                .collect(Collectors.toList());

        return new AttendanceListResponse(attendanceList);
    }
}
