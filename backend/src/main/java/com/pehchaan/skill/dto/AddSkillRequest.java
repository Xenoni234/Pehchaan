package com.pehchaan.skill.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.UUID;

public record AddSkillRequest(
        @NotNull(message = "Choose a skill")
        UUID skillId,

        @NotNull(message = "Choose your level")
        @Pattern(regexp = "^(BEGINNER|INTERMEDIATE|ADVANCED|EXPERT)$", message = "Choose a valid level")
        String proficiencyLevel
) {
}
