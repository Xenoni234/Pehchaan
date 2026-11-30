import { fetchWithAuth } from './apiClient';

export interface WorkerSkill {
  id: string;
  skillId: string;
  skillName: string;
  category: string;
  description: string;
  proficiencyLevel: string;
  verificationStatus: string;
  verifiedAt: string | null;
}

export interface WorkerSkillListResponse {
  skills: WorkerSkill[];
}

export interface SkillCatalogItem {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
}

export const skillService = {
  async getMySkills(): Promise<WorkerSkillListResponse> {
    return fetchWithAuth('/workers/me/skills');
  },
  async getCatalog(): Promise<SkillCatalogItem[]> {
    return fetchWithAuth('/workers/me/skills/catalog');
  },
  async addSkill(skillId: string, proficiencyLevel: string): Promise<WorkerSkill> {
    return fetchWithAuth('/workers/me/skills', { method: 'POST', body: JSON.stringify({ skillId, proficiencyLevel }) });
  }
};
