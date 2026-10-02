package com.pehchaan.contractor.dto;

import java.util.List;

public class JobsListResponse {
    private List<JobResponse> jobs;

    public JobsListResponse() {
    }

    public JobsListResponse(List<JobResponse> jobs) {
        this.jobs = jobs;
    }

    public List<JobResponse> getJobs() {
        return jobs;
    }

    public void setJobs(List<JobResponse> jobs) {
        this.jobs = jobs;
    }
}
