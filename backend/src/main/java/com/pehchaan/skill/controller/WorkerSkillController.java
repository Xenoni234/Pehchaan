package com.pehchaan.skill.controller;

import com.pehchaan.skill.dto.WorkerSkillListResponse;
import com.pehchaan.skill.service.WorkerSkillService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workers/me/skills")
public class WorkerSkillController {

    private final WorkerSkillService workerSkillService;

    public WorkerSkillController(WorkerSkillService workerSkillService) {
        this.workerSkillService = workerSkillService;
    }

    @GetMapping("/catalog")
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public java.util.List<com.pehchaan.skill.dto.SkillCatalogItem> getCatalog() {
        return workerSkillService.getCatalog();
    }

    @org.springframework.web.bind.annotation.PostMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<com.pehchaan.skill.dto.WorkerSkillResponse> addSkill(
            @AuthenticationPrincipal Jwt jwt,
            @jakarta.validation.Valid @org.springframework.web.bind.annotation.RequestBody com.pehchaan.skill.dto.AddSkillRequest request) {
        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED).body(workerSkillService.addSkill(jwt.getSubject(), request));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_WORKER')")
    public ResponseEntity<WorkerSkillListResponse> getMySkills(@AuthenticationPrincipal Jwt jwt) {
        WorkerSkillListResponse response = workerSkillService.getMySkills(jwt.getSubject());
        return ResponseEntity.ok(response);
    }
}
