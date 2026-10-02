package com.pehchaan.employment.dto;

import java.util.List;

public record EmploymentsListResponse(
    List<EmploymentResponse> employments
) {
}
