package com.pehchaan.opportunity.service;

import com.pehchaan.contractor.entity.Job;
import com.pehchaan.contractor.repository.ContractorRepository;
import com.pehchaan.contractor.repository.JobRepository;
import com.pehchaan.notification.entity.Notification;
import com.pehchaan.notification.repository.NotificationRepository;
import com.pehchaan.opportunity.dto.ApplicantResponse;
import com.pehchaan.opportunity.dto.OpportunityResponse;
import com.pehchaan.opportunity.entity.JobApplication;
import com.pehchaan.opportunity.repository.JobApplicationRepository;
import com.pehchaan.worker.entity.Worker;
import com.pehchaan.worker.repository.WorkerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/** Open contractor jobs that verified workers can apply to, and the applicants contractors see. */
@Service
public class OpportunityService {

    private final JobRepository jobRepository;
    private final JobApplicationRepository applicationRepository;
    private final WorkerRepository workerRepository;
    private final ContractorRepository contractorRepository;
    private final NotificationRepository notificationRepository;

    public OpportunityService(JobRepository jobRepository, JobApplicationRepository applicationRepository,
                              WorkerRepository workerRepository, ContractorRepository contractorRepository,
                              NotificationRepository notificationRepository) {
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.workerRepository = workerRepository;
        this.contractorRepository = contractorRepository;
        this.notificationRepository = notificationRepository;
    }

    private Worker worker(UUID userId) {
        return workerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));
    }

    @Transactional(readOnly = true)
    public List<OpportunityResponse> listOpen(UUID userId) {
        Worker worker = worker(userId);
        Set<UUID> applied = applicationRepository.findByWorkerId(worker.getId()).stream()
                .map(JobApplication::getJobId).collect(Collectors.toSet());
        // Jobs at sites with a GPS pin first (they show on the map and support check-in), newest first within each group.
        return jobRepository.findTop50ByStatusOrderByCreatedAtDesc("OPEN").stream()
                .map(job -> toResponse(job, applied.contains(job.getId())))
                .sorted(java.util.Comparator.comparing((OpportunityResponse o) -> o.latitude() == null))
                .toList();
    }

    @Transactional
    public OpportunityResponse apply(UUID userId, UUID jobId) {
        Worker worker = worker(userId);
        if (!"VERIFIED".equals(worker.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can apply once your Pehchaan ID is verified");
        }
        Job job = jobRepository.findById(jobId)
                .filter(j -> "OPEN".equals(j.getStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "This job is no longer open"));
        if (applicationRepository.existsByJobIdAndWorkerId(jobId, worker.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied for this job");
        }
        JobApplication application = new JobApplication();
        application.setJobId(jobId);
        application.setWorkerId(worker.getId());
        applicationRepository.saveAndFlush(application);

        UUID contractorUser = job.getContractor().getUserId();
        if (contractorUser != null) {
            Notification n = new Notification();
            n.setUserId(contractorUser);
            n.setType("JOB_APPLICATION");
            n.setTitle("New applicant for " + job.getTitle());
            n.setMessage(worker.getName() + (worker.getPehchaanId() != null ? " (" + worker.getPehchaanId() + ")" : "")
                    + " applied. Review and assign them from the job page.");
            n.setPriority("HIGH");
            n.setActionUrl("/contractor/jobs/" + job.getId());
            notificationRepository.save(n);
        }
        return toResponse(job, true);
    }

    @Transactional(readOnly = true)
    public List<ApplicantResponse> applicants(UUID contractorUserId, UUID jobId) {
        var contractor = contractorRepository.findByUserId(contractorUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not a contractor"));
        Job job = jobRepository.findById(jobId)
                .filter(j -> j.getContractor().getId().equals(contractor.getId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found"));
        return applicationRepository.findByJobIdOrderByCreatedAtDesc(job.getId()).stream()
                .map(a -> {
                    Worker w = workerRepository.findById(a.getWorkerId()).orElse(null);
                    return new ApplicantResponse(a.getId(), a.getWorkerId(),
                            w != null ? w.getName() : "Worker", w != null ? w.getPehchaanId() : null,
                            w != null ? w.getPhone() : null, w != null ? w.getCategory() : null,
                            a.getStatus(), a.getCreatedAt());
                })
                .toList();
    }

    private OpportunityResponse toResponse(Job job, boolean applied) {
        var site = job.getWorksite();
        String location = site == null ? null
                : java.util.stream.Stream.of(site.getCity(), site.getState()).filter(s -> s != null && !s.isBlank())
                        .collect(Collectors.joining(", "));
        return new OpportunityResponse(job.getId(), job.getTitle(), job.getDescription(),
                job.getContractor().getCompanyName(), site != null ? site.getName() : null, location,
                site != null ? site.getLatitude() : null, site != null ? site.getLongitude() : null,
                job.getWageAmount(), job.getWageType(), job.getEmploymentType(), job.getStartDate(), applied);
    }
}
