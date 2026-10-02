package com.pehchaan.wage.dto;

import java.util.List;

public record WageRecordListResponse(
        List<WageRecordResponse> wages
) {
}
