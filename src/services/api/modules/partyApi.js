import { apiClient } from "@/services/api";
import { ENDPOINTS } from "@/services/api/endpoints";

export const PARTY_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isPartyUuid(value) {
  return PARTY_UUID_RE.test(String(value || "").trim());
}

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
  return `${contextLabel}: backend did not return [${missing.join(", ")}].`;
}

const stringOrEmpty = (val) => (typeof val === "string" ? val.trim() : "");

export const partyApi = {
  // 1. Create a party
  createParty: async ({ banner_url = "", description = "", is_hiring = true, logo_url = "", name, slug }) => {
    return apiClient.post(ENDPOINTS.PARTIES.BASE, {
      banner_url: stringOrEmpty(banner_url),
      description: stringOrEmpty(description),
      is_hiring: Boolean(is_hiring),
      logo_url: stringOrEmpty(logo_url),
      name: stringOrEmpty(name),
      slug: stringOrEmpty(slug),
    });
  },

  // 2. Get authenticated user's parties
  getMyParties: async () => {
    return apiClient.get(ENDPOINTS.PARTIES.MY);
  },

  // 3. Browse/search available parties
  getAvailableParties: async ({ search = "", page = 1, limit = 20 } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (page) params.set("page", String(page));
    if (limit) params.set("limit", String(limit));
    const qs = params.toString();
    return apiClient.get(`${ENDPOINTS.PARTIES.AVAILABLE}${qs ? `?${qs}` : ""}`);
  },

  // 4. Get party details (with members, portfolio & skills)
  getPartyById: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.DETAIL(partyId));
  },

  // 5. Update a party (PUT full replacement)
  updateParty: async (partyId, { banner_url = "", description = "", is_hiring = true, logo_url = "", name }) => {
    return apiClient.put(ENDPOINTS.PARTIES.DETAIL(partyId), {
      banner_url: stringOrEmpty(banner_url),
      description: stringOrEmpty(description),
      is_hiring: Boolean(is_hiring),
      logo_url: stringOrEmpty(logo_url),
      name: stringOrEmpty(name),
    });
  },

  // 6. Delete a party
  deleteParty: async (partyId) => {
    return apiClient.delete(ENDPOINTS.PARTIES.DETAIL(partyId));
  },

  // 7. Invite a member by user_id UUID
  inviteMember: async (partyId, { user_id, message = "" }) => {
    return apiClient.post(ENDPOINTS.PARTIES.INVITE(partyId), { user_id, message });
  },

  // 8. List party invitations by party UUID
  getPartyInvitations: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.INVITATIONS(partyId));
  },

  // 9. Accept a party invitation
  acceptInvitation: async (invitationId) => {
    return apiClient.post(ENDPOINTS.PARTIES.ACCEPT_INVITATION(invitationId));
  },

  // 10. Reject a party invitation with reason
  rejectInvitation: async (invitationId, reason = "") => {
    return apiClient.post(ENDPOINTS.PARTIES.REJECT_INVITATION(invitationId), { reason });
  },

  // 11. Get party members list
  getPartyMembers: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.MEMBERS(partyId));
  },

  // 12. Remove a member from a party
  removeMember: async (partyId, memberId) => {
    return apiClient.delete(ENDPOINTS.PARTIES.MEMBER(partyId, memberId));
  },

  // 13. Leave a party with reason
  leaveParty: async (partyId, reason = "") => {
    return apiClient.post(ENDPOINTS.PARTIES.LEAVE(partyId), { reason });
  },

  // 14. Get party portfolio items
  getPartyPortfolio: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.PORTFOLIO(partyId));
  },

  // 15. Add party portfolio item
  addPortfolio: async (partyId, { description = "", github_url = null, image_url = null, project_url = null, title }) => {
    return apiClient.post(ENDPOINTS.PARTIES.PORTFOLIO(partyId), {
      description,
      github_url,
      image_url,
      project_url,
      title,
    });
  },

  // 16. Update party portfolio item (PUT full replacement)
  updatePortfolio: async (portfolioId, { description = "", github_url = null, image_url = null, project_url = null, title }) => {
    return apiClient.put(ENDPOINTS.PARTIES.PORTFOLIO_DETAIL(portfolioId), {
      description,
      github_url,
      image_url,
      project_url,
      title,
    });
  },

  // 17. Delete party portfolio item
  deletePortfolio: async (portfolioId) => {
    return apiClient.delete(ENDPOINTS.PARTIES.PORTFOLIO_DETAIL(portfolioId));
  },

  // 18. Get party skills and experience levels
  getPartySkills: async (partyId) => {
    return apiClient.get(ENDPOINTS.PARTIES.SKILLS(partyId));
  },

  // 19. Add party skill
  addSkill: async (partyId, { experience_level = "mid", skill_name }) => {
    return apiClient.post(ENDPOINTS.PARTIES.SKILLS(partyId), { experience_level, skill_name });
  },

  // 20. Update party skill (PUT full replacement)
  updateSkill: async (skillId, { experience_level = "mid", skill_name }) => {
    return apiClient.put(ENDPOINTS.PARTIES.SKILLS_DETAIL(skillId), { experience_level, skill_name });
  },

  // 21. Delete party skill
  deleteSkill: async (skillId) => {
    return apiClient.delete(ENDPOINTS.PARTIES.SKILLS_DETAIL(skillId));
  },

  // 22. List caller's active party quests
  getActiveQuests: async () => {
    return apiClient.get(ENDPOINTS.PARTIES.TASK_MANAGEMENT.ACTIVE_QUESTS);
  },

  // 23. Get quest dashboard
  getQuestDashboard: async (questId) => {
    return apiClient.get(
      `${ENDPOINTS.PARTIES.TASK_MANAGEMENT.DASHBOARD}?quest_id=${encodeURIComponent(questId)}`,
    );
  },

  // 24. List members & assignments for a quest
  getQuestMembers: async (questId) => {
    return apiClient.get(
      `${ENDPOINTS.PARTIES.TASK_MANAGEMENT.MEMBERS}?quest_id=${encodeURIComponent(questId)}`,
    );
  },

  // 25. Assign members to a milestone (Lead only)
  assignMilestone: async (milestoneId, { member_ids, start_date, end_date, note = "" }) => {
    return apiClient.post(ENDPOINTS.PARTIES.TASK_MANAGEMENT.ASSIGN_MILESTONE(milestoneId), {
      member_ids,
      start_date,
      end_date,
      note,
    });
  },

  // 26. List assignees for a milestone
  getMilestoneAssignments: async (milestoneId) => {
    return apiClient.get(ENDPOINTS.PARTIES.TASK_MANAGEMENT.MILESTONE_ASSIGNMENTS(milestoneId));
  },
};

export default partyApi;
