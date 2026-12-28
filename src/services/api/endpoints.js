// 27-11-2026
export const ENDPOINTS = {
  // 1. Authentication
  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH_TOKEN: "/auth/refresh-token",
    REGISTER_ACCOUNT_TYPE: "/auth/register/account-type",
    ACCOUNT_TYPE: "/auth/account-type",
    CHANGE_PASSWORD: "/auth/change-password",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
    RESEND_VERIFICATION: "/auth/resend-verification",
    VERIFY_EMAIL: "/auth/verify-email",
    ACCOUNT: "/auth/account",

   // Two-factor authentication
    TWO_FA: {
      SETUP: "/auth/2fa/setup",
      VERIFY_SETUP: "/auth/2fa/verify-setup",
      VERIFY_LOGIN: "/auth/2fa/verify-login",
      VERIFY_RECOVERY_CODE: "/auth/2fa/verify-recovery-code",
      DISABLE: "/auth/2fa/disable",
      REGENERATE_RECOVERY_CODES: "/auth/2fa/recovery-codes/regenerate",
    },
  },

  // 2. OAuth
  OAUTH: {
    GOOGLE_LOGIN: "/oauth/google/login",
    GOOGLE_CALLBACK: "/oauth/google/callback",
    GITHUB_LOGIN: "/oauth/github/login",
    GITHUB_CALLBACK: "/oauth/github/callback",
  },

  // 3. Profile
  PROFILE: {
    BASE: "/v1/profile",
    INDIVIDUAL: "/v1/profile/individual",
    AGENCY: "/v1/profile/agency",
    CLIENT: "/v1/profile/client",
    AVATAR: "/v1/profile/avatar",
    LOGO: "/v1/profile/logo",
    UPLOAD_RESUME: "/v1/profile/upload-resume",
    RESUME: "/v1/profile/resume",
    CHECK_SLUG: "/v1/profile/check-slug",
    POINTS: "/v1/profile/points",
    EXPORT: "/v1/profile/export",
    PUBLIC_PROFILE: (slug) => `/v1/u/${slug}`,
  },

  // 4. Projects
  PROJECTS: {
    BASE: "/v1/projects",
    MY: "/v1/projects/my",
    SEARCH: "/v1/projects/search",
    DETAIL: (projectId) => `/v1/projects/${projectId}`,
    PUBLISH: (projectId) => `/v1/projects/${projectId}/publish`,
    CLOSE: (projectId) => `/v1/projects/${projectId}/close`,
    REOPEN: (projectId) => `/v1/projects/${projectId}/reopen`,
  },

  // 5. Quests
  QUESTS: {
    BASE: "/v1/quests",
    BOARD_SUMMARY: "/v1/quests/board/summary",
    MY_WORK: "/v1/quests/my-work",
    SAVED: "/v1/quests/saved",
    DETAIL: (questId) => `/v1/quests/${questId}`,
    PUBLISH: (questId) => `/v1/quests/${questId}/publish`,
    REJECT: (questId) => `/v1/quests/${questId}/reject`,
    SAVE: (questId) => `/v1/quests/${questId}/save`,
    APPLY: (questId) => `/v1/quests/${questId}/apply`,
    APPLICATIONS: (questId) => `/v1/quests/${questId}/applications`,
    ACCEPT_APPLICATION: (questId, applicationId) =>
      `/v1/quests/${questId}/applications/${applicationId}/accept`,
    REJECT_APPLICATION: (questId, applicationId) =>
      `/v1/quests/${questId}/applications/${applicationId}/reject`,
    WITHDRAW_APPLICATION: (questId, applicationId) =>
      `/v1/quests/${questId}/applications/${applicationId}/withdraw`,
    QUEST_APPLICATIONS: (questId) => `/v1/quests/${questId}/applications`,
    MILESTONES: (questId) => `/v1/quests/${questId}/milestones`,
    APPROVE_ROADMAP: (questId) =>
      `/v1/quests/${questId}/milestones/approve-roadmap`,
    SUBMIT_ROADMAP: (questId) =>
      `/v1/quests/${questId}/milestones/submit-roadmap`,
    MILESTONE: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}`,
    UPLOAD_MILESTONE_ATTACHMENT: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/attachments`,
    APPROVE_MILESTONE: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/approve`,
    FUND_MILESTONE: (questId, milestoneId) => `/v1/quests/${questId}/milestones/${milestoneId}/fund`,
    CONFIRM_MILESTONE_FUNDING: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/fund/confirm`,
    MILESTONE_PAYMENT: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/payment`,
    MILESTONE_REFUND: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/refund`,
    RELEASE_MILESTONE: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/release`,
    REQUEST_MILESTONE_REVISION: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/request-revision`,
    RESUBMIT_MILESTONE: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/resubmit`,
    MILESTONE_REVISIONS: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/revisions`,
    SEND_MILESTONE_FOR_REVIEW: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/send-for-review`,
    SUBMIT_MILESTONE_FOR_RELEASE: (questId, milestoneId) =>
      `/v1/quests/${questId}/milestones/${milestoneId}/submit-for-release`,
  },

  CLIENT_TASK_MANAGEMENT: {
    METRICS: "/v1/client/task-management/metrics",
    ACTIVE_QUESTS: "/v1/client/task-management/quests/active",
    QUEST_ACTIVITIES: (questId) =>
      `/v1/client/task-management/quests/${questId}/activities`,
    APPROVE_QUEST: (questId) =>
      `/v1/client/task-management/quests/${questId}/approve`,
    CANCEL_QUEST_APPROVAL: (questId) =>
      `/v1/client/task-management/quests/${questId}/cancel-approval`,
    QUEST_DASHBOARD: (questId) =>
      `/v1/client/task-management/quests/${questId}/dashboard`,
    QUEST_MILESTONES: (questId) =>
      `/v1/client/task-management/quests/${questId}/milestones`,
    MILESTONE: (milestoneId) =>
      `/v1/client/task-management/milestones/${milestoneId}`,
    APPROVE_MILESTONE: (milestoneId) =>
      `/v1/client/task-management/milestones/${milestoneId}/approve`,
    CANCEL_MILESTONE_APPROVAL: (milestoneId) =>
      `/v1/client/task-management/milestones/${milestoneId}/cancel-approval`,
    MILESTONE_TASKS: (milestoneId) =>
      `/v1/client/task-management/milestones/${milestoneId}/tasks`,
    TASK_STATUS: (taskId) =>
      `/v1/client/task-management/tasks/${taskId}/status`,
  },

  // 6. Applications
  APPLICATIONS: {
    MY: "/v1/applications/my",
    APPLY: (projectId) => `/v1/projects/${projectId}/apply`,
    PROJECT_APPLICATIONS: (projectId) => `/v1/projects/${projectId}/applications`,
    DETAIL: (applicationId) => `/v1/applications/${applicationId}`,
    ACCEPT: (applicationId) => `/v1/applications/${applicationId}/accept`,
    SHORTLIST: (applicationId) => `/v1/applications/${applicationId}/shortlist`,
    REJECT: (applicationId) => `/v1/applications/${applicationId}/reject`,
    QUEST_APPLICATION: (questId) => `/v1/quests/${questId}/apply`,
    QUEST_APPLICATIONS: (questId) => `/v1/quests/${questId}/applications`,
  },

  // 7. Contracts
  CONTRACTS: {
    BASE: "/contracts",
    CLIENT: "/contracts/client",
    FREELANCER: "/contracts/freelancer",
    DETAIL: (id) => `/contracts/${id}`,
    SIGN: (id) => `/contracts/${id}/sign`,
    COMPLETE: (id) => `/contracts/${id}/complete`,
    CANCEL: (id) => `/contracts/${id}/cancel`,
  },

  // 8. Milestones
  MILESTONES: {
    BASE: "/milestones",
    CONTRACT: (contractId) => `/milestones/contract/${contractId}`,
    DETAIL: (id) => `/milestones/${id}`,
    SUBMIT: (id) => `/milestones/${id}/submit`,
    APPROVE: (id) => `/milestones/${id}/approve`,
    REJECT: (id) => `/milestones/${id}/reject`,
    PAY: (id) => `/milestones/${id}/pay`,
  },

  // 9. Settings & Locations
  SETTINGS: {
    ACCOUNT: "/v1/settings/account",
    ACCOUNT_DEACTIVATE: "/v1/settings/account/deactivate",
    NOTIFICATIONS: "/v1/settings/notifications",
    PRIVACY: "/v1/settings/privacy",
    SESSIONS: "/v1/settings/sessions",
    SESSIONS_OTHERS: "/v1/settings/sessions/others",
    SESSION_DETAIL: (id) => `/v1/settings/sessions/${id}`,
  },

  LOCATIONS: {
    COUNTRIES: "/v1/locations/countries",
    CITIES: "/v1/locations/cities",
  },

  // 10. Admin Verification
  ADMIN_VERIFICATION: {
    QUEUE: "/v1/admin/verification/queue",
    APPROVE: (id) => `/v1/admin/verification/${id}/approve`,
    REJECT: (id) => `/v1/admin/verification/${id}/reject`,
  },

  // 11. Submissions
  SUBMISSIONS: {
    BASE: "/v1/submissions",
    MILESTONE: (milestoneId) => `/v1/submissions/milestone/${milestoneId}`,
    DETAIL: (id) => `/v1/submissions/${id}`,
    APPROVE: (id) => `/v1/submissions/${id}/approve`,
    REJECT: (id) => `/v1/submissions/${id}/reject`,
  },

  // 12. Teams
  TEAMS: {
    BASE: "/v1/teams",
    MY: "/v1/teams/my",
    DETAIL: (teamId) => `/v1/teams/${teamId}`,
    ACCEPT_INVITATION: (invitationId) => `/v1/teams/invitation/${invitationId}/accept`,
    REJECT_INVITATION: (invitationId) => `/v1/teams/invitation/${invitationId}/reject`,
    INVITE: (teamId) => `/v1/teams/${teamId}/invite`,
    LEAVE: (teamId) => `/v1/teams/${teamId}/leave`,
    MEMBER: (teamId, memberId) => `/v1/teams/${teamId}/member/${memberId}`,
    PORTFOLIO: (teamId) => `/v1/teams/${teamId}/portfolio`,
    PORTFOLIO_DETAIL: (portfolioId) => `/v1/teams/portfolio/${portfolioId}`,
    SKILLS: (teamId) => `/v1/teams/${teamId}/skills`,
    SKILLS_DETAIL: (skillId) => `/v1/teams/skills/${skillId}`,
  },

  // 13. Verification
  VERIFICATION: {
    STATUS: "/v1/verification/status",
    IDENTITY_STATUS: "/v1/verification/identity/status",
    IDENTITY_SUBMIT: "/v1/verification/identity/submit",
    BUSINESS_SUBMIT: "/v1/verification/business/submit",
    RESUBMIT: (recordId) => `/v1/verification/resubmit/${recordId}`,
  },

  // 14. Billing, Client Payment Methods, Freelancer Payout Methods & Wallet (OpenAPI)
  BILLING: {
    SETTINGS: "/v1/settings/billing",
    CLIENT_PAYMENT_METHODS: "/v1/settings/billing/payment-methods",
    CLIENT_PAYMENT_METHOD_DETAIL: (id) => `/v1/settings/billing/payment-methods/${id}`,
    CLIENT_PAYMENT_METHOD_PRIMARY: (id) => `/v1/settings/billing/payment-methods/${id}/primary`,
    PAYOUT_METHODS: "/v1/settings/billing/payout-methods",
    PAYOUT_METHOD_DETAIL: (id) => `/v1/settings/billing/payout-methods/${id}`,
    PAYOUT_METHOD_PRIMARY: (id) => `/v1/settings/billing/payout-methods/${id}/primary`,
  },

  // 15. Wallet
  WALLET: {
    BASE: "/v1/me/wallet",
    TRANSACTIONS: "/v1/me/wallet/transactions",
    WITHDRAW: "/v1/me/wallet/withdraw",
    WITHDRAWALS: "/v1/me/wallet/withdrawals",
    WITHDRAWAL_DETAIL: (payoutId) => `/v1/me/wallet/withdrawals/${payoutId}`,
  },

  // 16. Notifications
  // NOTE: /v1/settings/notifications exists in live OpenAPI; feed endpoints below
  // are prepared for when backend notifications feed ships.
  NOTIFICATIONS: {
    BASE: "/v1/notifications",
    MARK_READ: (id) => `/v1/notifications/${id}/read`,
    MARK_UNREAD: (id) => `/v1/notifications/${id}/unread`,
    MARK_ALL_READ: "/v1/notifications/read-all",
    DELETE: (id) => `/v1/notifications/${id}`,
  },

  // 17. Communication
  COMMUNICATION: {
    CHANNELS: "/v1/communication/channels",
    SEARCH: "/v1/communication/search",
    CENTRIFUGO_TOKEN: "/v1/communication/token",
    CHANNEL: (channelId) => `/v1/communication/channels/${encodeURIComponent(channelId)}`,
    CHANNEL_MUTE: (channelId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/mute`,
    PINNED_CHANNEL_MESSAGES: (channelId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/pinned`,
    CHANNEL_MEMBERS: (channelId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/members`,
    CHANNEL_MESSAGES: (channelId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/messages`,
    CHANNEL_MESSAGE: (channelId, messageId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}`,
    PIN_CHANNEL_MESSAGE: (channelId, messageId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/pin`,
    CHANNEL_MESSAGE_REACTIONS: (channelId, messageId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/reactions`,
    CHANNEL_MESSAGE_REACTION: (channelId, messageId, reactionId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/messages/${encodeURIComponent(messageId)}/reactions/${encodeURIComponent(reactionId)}`,
    CHANNEL_FILES: (channelId) =>
      `/v1/communication/channels/${encodeURIComponent(channelId)}/files`,
    CENTRIFUGO_SUBSCRIBE_PROXY: "/v1/communication/centrifugo/subscribe-proxy",
  },

  // 18. Party Formation & Task Management
  PARTIES: {
    BASE: "/v1/parties",
    MY: "/v1/parties/my",
    AVAILABLE: "/v1/parties/available",
    DETAIL: (partyId) => `/v1/parties/${partyId}`,
    INVITE: (partyId) => `/v1/parties/${partyId}/invite`,
    INVITATIONS: (partyId) => `/v1/parties/${partyId}/invitations`,
    ACCEPT_INVITATION: (invitationId) => `/v1/parties/invitation/${invitationId}/accept`,
    REJECT_INVITATION: (invitationId) => `/v1/parties/invitation/${invitationId}/reject`,
    MEMBERS: (partyId) => `/v1/parties/${partyId}/members`,
    MEMBER: (partyId, memberId) => `/v1/parties/${partyId}/member/${memberId}`,
    PORTFOLIO: (partyId) => `/v1/parties/${partyId}/portfolio`,
    PORTFOLIO_DETAIL: (portfolioId) => `/v1/parties/portfolio/${portfolioId}`,
    SKILLS: (partyId) => `/v1/parties/${partyId}/skills`,
    SKILLS_DETAIL: (skillId) => `/v1/parties/skills/${skillId}`,
    LEAVE: (partyId) => `/v1/parties/${partyId}/leave`,
    TASK_MANAGEMENT: {
      ACTIVE_QUESTS: "/v1/party/task-management/quests/active",
      DASHBOARD: "/v1/party/task-management/dashboard",
      MEMBERS: "/v1/party/task-management/members",
      ASSIGN_MILESTONE: (milestoneId) =>
        `/v1/party/task-management/milestones/${milestoneId}/assign`,
      MILESTONE_ASSIGNMENTS: (milestoneId) =>
        `/v1/party/task-management/milestones/${milestoneId}/assignments`,
    },
  },
};

export default ENDPOINTS;
