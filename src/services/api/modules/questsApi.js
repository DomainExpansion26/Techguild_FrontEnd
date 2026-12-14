import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

// 27-11-2026
export const questsApi = {
  // List tier-locked quests with cursor pagination + filters
  getQuests: async (params = {}) => {
    return apiClient.get(ENDPOINTS.QUESTS.BASE, { params });
  },

  // List logged-in client's own quests (currently backed by task-management active quests)
  getClientQuests: async (params = {}) => {
    return apiClient.get(ENDPOINTS.CLIENT_TASK_MANAGEMENT.ACTIVE_QUESTS, { params });
  },

  // Create a quest draft (client only)
  createQuest: async (questData) => {
    return apiClient.post(ENDPOINTS.QUESTS.BASE, questData);
  },

  // Alias for createQuest
  createQuestDraft: async (payload) => {
    return apiClient.post(ENDPOINTS.QUESTS.BASE, payload);
  },

  // Freelancer quest board KPIs, recent applications and recommended quests
  getBoardSummary: async () => {
    return apiClient.get(ENDPOINTS.QUESTS.BOARD_SUMMARY);
  },

  // Every quest bookmarked by the caller
  getSavedQuests: async (params = {}) => {
    return apiClient.get(ENDPOINTS.QUESTS.SAVED, { params });
  },

  // Full quest details including milestones and required skills
  getQuestById: async (questId) => {
    return apiClient.get(ENDPOINTS.QUESTS.DETAIL(questId));
  },

  // Update a draft quest (client only)
  updateQuest: async (questId, questData) => {
    return apiClient.patch(ENDPOINTS.QUESTS.DETAIL(questId), questData);
  },

  // Alias for updateQuest
  updateQuestDraft: async (questId, payload) => {
    return apiClient.patch(ENDPOINTS.QUESTS.DETAIL(questId), payload);
  },

  // Publish a draft quest (client only)
  publishQuest: async (questId, payload = {}) => {
    return apiClient.post(ENDPOINTS.QUESTS.PUBLISH(questId), payload);
  },

  // Reject / cancel a quest and refund escrow (client only)
  rejectQuest: async (questId, payload = {}) => {
    const body = typeof payload === "string" ? { reason: payload } : payload;
    return apiClient.post(ENDPOINTS.QUESTS.REJECT(questId), body);
  },

  // Bookmark / unbookmark a quest
  toggleSaveQuest: async (questId) => {
    return apiClient.post(ENDPOINTS.QUESTS.SAVE(questId));
  },

  // Apply to a quest (freelancer)
  applyToQuest: async (questId, { cover_letter, proposed_budget, currency, estimated_duration }) => {
    return apiClient.post(ENDPOINTS.QUESTS.APPLY(questId), {
      cover_letter,
      proposed_budget,
      currency,
      estimated_duration,
    });
  },

  // Get applications for a quest (client only)
  getQuestApplications: async (questId) => {
    return apiClient.get(ENDPOINTS.QUESTS.QUEST_APPLICATIONS(questId));
  },

  // Accept an application for a quest (client only; live endpoint expects no request body)
  acceptApplication: async (questId, applicationId) => {
    return apiClient.post(
      ENDPOINTS.QUESTS.ACCEPT_APPLICATION(questId, applicationId)
    );
  },

  // Reject an application for a quest (client only)
  rejectApplication: async (questId, applicationId, payload = {}) => {
    const body = typeof payload === "string" ? { reason: payload } : payload;
    return apiClient.post(
      ENDPOINTS.QUESTS.REJECT_APPLICATION(questId, applicationId),
      body
    );
  },

  // Fund a milestone for a quest (client only)
  fundQuestMilestone: async (questId, milestoneId, payload = {}) => {
    return apiClient.post(ENDPOINTS.QUESTS.FUND_MILESTONE(questId, milestoneId), payload);
  },
};

export default questsApi;
