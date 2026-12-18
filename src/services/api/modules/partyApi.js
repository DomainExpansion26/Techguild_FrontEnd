import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

/**
 * Extract a user-friendly message from an RFC 7807 ErrorModel.json response.
 */
export function getPartyApiError(err, fallback = "Something went wrong. Please try again.") {
  const data = err?.response?.data || err?.data || err;
  if (typeof data?.detail === "string" && data.detail.trim()) return data.detail;
  if (Array.isArray(data?.errors) && data.errors[0]?.message) return data.errors[0].message;
  if (typeof data?.title === "string" && data.title.trim()) return data.title;
  if (typeof err?.message === "string" && err.message.trim()) return err.message;
  return fallback;
}

/**
 * Inspect an API object (or first item of a non-empty list) for missing required fields.
 * Returns a single snackbar-ready message, or null if all fields are present.
 */
export function getMissingFieldsMessage(data, requiredFields, contextLabel) {
  if (!data || !Array.isArray(requiredFields) || requiredFields.length === 0) return null;
  const sample = Array.isArray(data) ? data[0] : data;
  if (!sample || typeof sample !== "object") return null;
  const missing = requiredFields.filter(
    (f) => sample[f] === undefined || sample[f] === null || sample[f] === "",
  );
  if (missing.length === 0) return null;
  return `${contextLabel}: backend did not return [${missing.join(", ")}]. Showing blank values.`;
}

export const partyApi = {
  // 1. Browse/search available parties
  getAvailableParties: async ({ search = "", page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (page) params.set("page", String(page));
    if (limit) params.set("limit", String(limit));
    const qs = params.toString();
    return apiClient.get(`${ENDPOINTS.PARTIES.AVAILABLE}${qs ? `?${qs}` : ""}`);
  },

  // 2. List party invitations by UUID
  getPartyInvitations: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.INVITATIONS(partyId));
  },

  // 3. Accept a party invitation
  acceptInvitation: async (invitationId) => {
    return apiClient.post(ENDPOINTS.PARTIES.ACCEPT_INVITATION(invitationId));
  },

  // 4. Reject a party invitation with reason
  rejectInvitation: async (invitationId, reason = "") => {
    return apiClient.post(ENDPOINTS.PARTIES.REJECT_INVITATION(invitationId), { reason });
  },

  // 5. Get party members list
  getPartyMembers: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.MEMBERS(partyId));
  },

  // 6. Get party portfolio items
  getPartyPortfolio: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.PORTFOLIO(partyId));
  },

  // 7. Get party skills and experience levels
  getPartySkills: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.SKILLS(partyId));
  },

  // 8. Leave a party with reason
  leaveParty: async (partyId, reason = "") => {
    return apiClient.post(ENDPOINTS.PARTIES.LEAVE(partyId), { reason });
  },

  // 9. List caller's active party quests
  getActiveQuests: async () => {
    return apiClient.get(ENDPOINTS.PARTIES.TASK_MANAGEMENT.ACTIVE_QUESTS);
  },

  // 10. Get quest dashboard
  getQuestDashboard: async (questId) => {
    return apiClient.get(
      `${ENDPOINTS.PARTIES.TASK_MANAGEMENT.DASHBOARD}?quest_id=${encodeURIComponent(questId)}`,
    );
  },

  // 11. List members & assignments for a quest
  getQuestMembers: async (questId) => {
    return apiClient.get(
      `${ENDPOINTS.PARTIES.TASK_MANAGEMENT.MEMBERS}?quest_id=${encodeURIComponent(questId)}`,
    );
  },

  // 12. Assign members to a milestone (Lead only)
  assignMilestone: async (milestoneId, { member_ids, start_date, end_date, note = "" }) => {
    return apiClient.post(ENDPOINTS.PARTIES.TASK_MANAGEMENT.ASSIGN_MILESTONE(milestoneId), {
      member_ids,
      start_date,
      end_date,
      note,
    });
  },

  // 13. List assignees for a milestone
  getMilestoneAssignments: async (milestoneId) => {
    return apiClient.get(ENDPOINTS.PARTIES.TASK_MANAGEMENT.MILESTONE_ASSIGNMENTS(milestoneId));
  },
};

export default partyApi;
