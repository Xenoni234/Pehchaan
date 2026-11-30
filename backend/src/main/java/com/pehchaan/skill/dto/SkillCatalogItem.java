package com.pehchaan.skill.dto;

import java.util.UUID;

public record SkillCatalogItem(UUID id, String name, String category, String description) {
}
