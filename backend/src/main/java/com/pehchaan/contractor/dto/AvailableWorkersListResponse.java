package com.pehchaan.contractor.dto;

import java.util.List;

public class AvailableWorkersListResponse {
    private List<AvailableWorkerResponse> workers;

    public AvailableWorkersListResponse() {}

    public AvailableWorkersListResponse(List<AvailableWorkerResponse> workers) {
        this.workers = workers;
    }

    public List<AvailableWorkerResponse> getWorkers() {
        return workers;
    }

    public void setWorkers(List<AvailableWorkerResponse> workers) {
        this.workers = workers;
    }
}
