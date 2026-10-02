package com.pehchaan.skill.dto;

import java.time.ZonedDateTime;
import java.util.UUID;

public record WorkerSkillResponse(
        UUID id,
        UUID skillId,
        String skillName,
        String category,
        String description,
        String proficiencyLevel,
        String verificationStatus,
        ZonedDateTime verifiedAt
) {
}
