package com.pehchaan.attendance.repository;

import com.pehchaan.attendance.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {
    List<Attendance> findByEmploymentWorkerIdOrderByAttendanceDateDesc(UUID workerId);

    List<Attendance> findByEmploymentContractorIdOrderByAttendanceDateDesc(UUID contractorId);
    List<Attendance> findByEmploymentContractorIdAndEmploymentIdOrderByAttendanceDateDesc(UUID contractorId, UUID employmentId);
    List<Attendance> findByEmploymentContractorIdAndAttendanceDateOrderByAttendanceDateDesc(UUID contractorId, java.time.LocalDate attendanceDate);
    List<Attendance> findByEmploymentContractorIdAndEmploymentIdAndAttendanceDateOrderByAttendanceDateDesc(UUID contractorId, UUID employmentId, java.time.LocalDate attendanceDate);

    boolean existsByEmploymentIdAndAttendanceDate(UUID employmentId, java.time.LocalDate attendanceDate);
    boolean existsByEmploymentIdAndAttendanceDateAndIdNot(UUID employmentId, java.time.LocalDate attendanceDate, UUID id);
}
