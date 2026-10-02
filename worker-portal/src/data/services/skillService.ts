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

export const skillService = {
  async getMySkills(): Promise<WorkerSkillListResponse> {
    return fetchWithAuth('/api/v1/workers/me/skills');
  }
};
