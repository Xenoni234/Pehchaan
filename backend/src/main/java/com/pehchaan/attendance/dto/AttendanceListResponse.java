package com.pehchaan.attendance.dto;

import java.util.List;

public record AttendanceListResponse(
        List<AttendanceResponse> attendance
) {
}
