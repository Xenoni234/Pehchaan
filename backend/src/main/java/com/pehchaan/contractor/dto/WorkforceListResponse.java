package com.pehchaan.contractor.dto;

import java.util.List;

public class WorkforceListResponse {
    private List<WorkforceResponse> workforce;

    public WorkforceListResponse() {}

    public WorkforceListResponse(List<WorkforceResponse> workforce) {
        this.workforce = workforce;
    }

    public List<WorkforceResponse> getWorkforce() {
        return workforce;
    }

    public void setWorkforce(List<WorkforceResponse> workforce) {
        this.workforce = workforce;
    }
}
