import { apiClient } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";
import { applicationsApi } from "@/services/api/modules/applicationsApi";
import { authApi } from "@/services/api/modules/authApi";
import {
  extractBackendErrorMessage,
  fetchMethodsWithErrorPropagation,
  readStoredSettings,
  getCachedStoredSettings,
  updateLocalSettings,
  submitLiveVerification,
} from "@/services/api/modules/billingMethodShared";
import { communicationApi } from "@/services/api/modules/communicationApi";
import { contractsApi } from "@/services/api/modules/contractsApi";
import { milestonesApi } from "@/services/api/modules/milestonesApi";
import { notificationsApi } from "@/services/api/modules/notificationsApi";
import { oauthApi } from "@/services/api/modules/oauthApi";
import { partyApi } from "@/services/api/modules/partyApi";
import { paymentMethodApi } from "@/services/api/modules/paymentMethodApi";
import { payoutMethodApi } from "@/services/api/modules/payoutMethodApi";
import { profileApi, buildIndividualUpdatePayload, buildAgencyUpdatePayload } from "@/services/api/modules/profileApi";
import { projectsApi } from "@/services/api/modules/projectsApi";
import { questsApi } from "@/services/api/modules/questsApi";
import { razorpayPaymentsApi, triggerReceiptDownload } from "@/services/api/modules/razorpayPaymentsApi";
import { settingsApi } from "@/services/api/modules/settingsApi";
import { submissionsApi } from "@/services/api/modules/submissionsApi";
import { taskManagementApi } from "@/services/api/modules/taskManagementApi";
import { teamsApi } from "@/services/api/modules/teamsApi";
import { twoFaApi } from "@/services/api/modules/twoFaApi";
import { verificationApi } from "@/services/api/modules/verificationApi";

describe("Complete API services contract & branch coverage", () => {
  beforeEach(() => {
    localStorage.setItem("techguild_token", "valid-api-jwt");
    jest.spyOn(apiClient, "get").mockResolvedValue({ ok: true, methods: [], transactions: [], notifications: [] });
    jest.spyOn(apiClient, "post").mockResolvedValue({ ok: true, data: { id: "new-1", type: "upi", status: "active" } });
    jest.spyOn(apiClient, "put").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "patch").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "delete").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "upload").mockResolvedValue({ ok: true, verification_record_id: "vr-1" });
  });

  test("applicationsApi covers all endpoints", async () => {
    await applicationsApi.getProjectApplications("p1");
    await applicationsApi.withdrawApplication("a1");
    await applicationsApi.acceptApplication("a1", "Welcome");
    await applicationsApi.shortlistApplication("a1", "Shortlisted");
    await applicationsApi.rejectApplication("a1", "Not a fit");
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.PROJECT_APPLICATIONS("p1"));
    expect(apiClient.delete).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.DETAIL("a1"));
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.ACCEPT("a1"), { message: "Welcome" });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.SHORTLIST("a1"), { message: "Shortlisted" });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.REJECT("a1"), { reason: "Not a fit" });
  });

  test("authApi covers remaining endpoints", async () => {
    await authApi.changePassword({ old_password: "a", new_password: "b", confirm_password: "b" });
    await authApi.forgotPassword({ email: "a@b.com" });
    await authApi.refreshAccessToken("rt-9");
    await authApi.setRegisteredAccountType({ email: "a@b.com", password: "pw", account_type: "client" });
    await authApi.resendVerificationEmail({ email: "a@b.com" });
    await authApi.deleteAccount();
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.CHANGE_PASSWORD, expect.any(Object));
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.FORGOT_PASSWORD, { email: "a@b.com" });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.REFRESH_TOKEN, { refresh_token: "rt-9" });
    expect(apiClient.delete).toHaveBeenCalledWith(ENDPOINTS.AUTH.ACCOUNT);
  });

  test("communicationApi covers every channel, message, pin, mute, and reaction call", async () => {
    await communicationApi.getChannels();
    await communicationApi.getCentrifugoToken();
    await communicationApi.searchMessages("hello");
    await communicationApi.createDirectMessageChannel("u2");
    await communicationApi.getChannelDetails("c1");
    await communicationApi.setChannelMuted("c1", true);
    await communicationApi.getPinnedChannelMessages("c1");
    await communicationApi.getChannelMembers("c1");
    await communicationApi.sendChannelMessage("c1", { body: "hi" });
    await communicationApi.updateChannelMessage("c1", "m1", { body: "edited" });
    await communicationApi.deleteChannelMessage("c1", "m1");
    await communicationApi.pinChannelMessage("c1", "m1");
    await communicationApi.unpinChannelMessage("c1", "m1");
    await communicationApi.addMessageReaction("c1", "m1", "👍");
    await communicationApi.removeMessageReaction("c1", "m1", "r1");
    await communicationApi.subscribeCentrifugoChannel({ user: "u1", channel: "c1" });
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.COMMUNICATION.CHANNELS);
    expect(apiClient.patch).toHaveBeenCalledWith(ENDPOINTS.COMMUNICATION.CHANNEL_MUTE("c1"), { muted: true });
    expect(apiClient.delete).toHaveBeenCalledWith(ENDPOINTS.COMMUNICATION.CHANNEL_MESSAGE_REACTION("c1", "m1", "r1"));
  });

  test("contractsApi, milestonesApi, submissionsApi cover all lifecycle operations", async () => {
    await contractsApi.createContract({ title: "C" });
    await contractsApi.getClientContracts();
    await contractsApi.getFreelancerContracts();
    await contractsApi.completeContract("c1", "done");
    await contractsApi.cancelContract("c1", "cancelled");
    expect(apiClient.put).toHaveBeenCalledWith(ENDPOINTS.CONTRACTS.CANCEL("c1"), { reason: "cancelled" });

    await milestonesApi.createMilestone({ contract_id: "c1", title: "M1", amount: 500 });
    await milestonesApi.getMilestonesByContract("c1");
    await milestonesApi.getMilestoneById("m1");
    await milestonesApi.updateMilestone("m1", { title: "M1-v2" });
    await milestonesApi.deleteMilestone("m1");
    await milestonesApi.approveMilestone("m1", "ok");
    await milestonesApi.rejectMilestone("m1", "revise");
    await milestonesApi.payMilestone("m1", "pay-ref");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.MILESTONES.PAY("m1"), { payment_reference: "pay-ref" });

    await submissionsApi.createSubmission({ milestone_id: "m1", message: "sub" });
    await submissionsApi.getSubmissionsByMilestone("m1");
    await submissionsApi.getSubmissionById("s1");
    await submissionsApi.updateSubmission("s1", { message: "updated" });
    await submissionsApi.deleteSubmission("s1");
    await submissionsApi.rejectSubmission("s1", "missing tests");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.SUBMISSIONS.REJECT("s1"), { reason: "missing tests" });
  });

  test("notificationsApi covers fetch, mark read/unread, mark all read, and delete", async () => {
    apiClient.get.mockResolvedValueOnce({
      notifications: [
        { id: "n1", type: "messages", title: "Hi", message: "Body", created_at: new Date().toISOString(), read: false },
        { id: "n2", type: "finance", title: "Paid", created_at: new Date(Date.now() - 36 * 3600 * 1000).toISOString(), read: true },
        { id: "n3", type: "task", title: "Due", created_at: new Date(Date.now() - 96 * 3600 * 1000).toISOString() },
      ],
    });
    const fetched = await notificationsApi.fetchNotifications({ role: "client" });
    expect(fetched.source).toBe("api");
    expect(fetched.notifications).toHaveLength(3);

    await notificationsApi.markNotificationRead({ userType: "client", id: "n1", read: true });
    await notificationsApi.markNotificationRead({ userType: "client", id: "n1", read: false });
    await notificationsApi.markAllNotificationsRead({ userType: "client" });
    await notificationsApi.deleteNotification({ userType: "client", id: "n2" });
    expect(apiClient.patch).toHaveBeenCalled();
  });

  test("oauthApi, partyApi, projectsApi, questsApi, settingsApi, teamsApi, twoFaApi, verificationApi", async () => {
    await oauthApi.handleGithubCallback("gc", "gs");
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.OAUTH.GITHUB_CALLBACK, { params: { code: "gc", state: "gs" } });

    await partyApi.getPartyInvitations("p1");
    await partyApi.acceptInvitation("inv1");
    await partyApi.rejectInvitation("inv1", "busy");
    await partyApi.getPartyMembers("p1");
    await partyApi.getPartyPortfolio("p1");
    await partyApi.getPartySkills("p1");
    await partyApi.leaveParty("p1", "done");
    await partyApi.getActiveQuests();
    await partyApi.getQuestDashboard("q1");
    await partyApi.getQuestMembers("q1");
    await partyApi.assignMilestone("m1", { member_ids: ["u1"], start_date: "2026-12-20", end_date: "2026-12-30" });
    await partyApi.getMilestoneAssignments("m1");

    await projectsApi.getProjects({ category: "web" });
    await projectsApi.getMyProjects();
    await projectsApi.searchProjects({ q: "react" });
    await projectsApi.getProjectById("pr1");
    await projectsApi.updateProject("pr1", { title: "Updated" });
    await projectsApi.deleteProject("pr1");
    await projectsApi.publishProject("pr1");
    await projectsApi.closeProject("pr1", "filled");
    await projectsApi.reopenProject("pr1", "reopened");

    await questsApi.getQuests({ status: "open" });
    await questsApi.getClientQuests();
    await questsApi.createQuest({ title: "Q" });
    await questsApi.createQuestDraft({ title: "QD" });
    await questsApi.getBoardSummary();
    await questsApi.getSavedQuests();
    await questsApi.getQuestById("q1");
    await questsApi.updateQuest("q1", { title: "Q2" });
    await questsApi.updateQuestDraft("q1", { title: "Q3" });
    await questsApi.publishQuest("q1");
    await questsApi.toggleSaveQuest("q1");
    await questsApi.applyToQuest("q1", { cover_letter: "Hi", proposed_budget: 1000, currency: "INR", estimated_duration: "1w" });
    await questsApi.getQuestApplications("q1");
    await questsApi.rejectApplication("q1", "a1", "no");
    await questsApi.fundQuestMilestone("q1", "m1", { amount: 500 });

    expect(settingsApi.hasValidToken()).toBe(true);
    await settingsApi.getAccountSettings();
    await settingsApi.updateAccountPassword({ password: "old", new_password: "new", confirm_password: "new" });
    await settingsApi.deactivateAccount({ password: "pw", confirmation: true });
    await settingsApi.deleteAccount({ password: "pw" });
    await settingsApi.getBillingSettings();
    await settingsApi.getPrivacySettings();
    await settingsApi.getSessions();
    await settingsApi.signOutOtherSessions();
    await settingsApi.revokeSession("sess-1");
    await settingsApi.getCountries();
    await settingsApi.searchCities({ country: "India", q: "Pun" });

    await teamsApi.createTeam({ name: "T1" });
    await teamsApi.getMyTeams();
    await teamsApi.getTeamById("t1");
    await teamsApi.updateTeam("t1", { name: "T2" });
    await teamsApi.deleteTeam("t1");
    await teamsApi.acceptInvitation("i1");
    await teamsApi.rejectInvitation("i1", "no");
    await teamsApi.inviteMember("t1", { user_id: "u2", message: "join" });
    await teamsApi.removeMember("t1", "u2");
    await teamsApi.addPortfolio("t1", { title: "Work" });
    await teamsApi.updatePortfolio("pf1", { title: "Work2" });
    await teamsApi.deletePortfolio("pf1");
    await teamsApi.addSkill("t1", { skill_name: "React", experience_level: "expert" });
    await teamsApi.updateSkill("sk1", { skill_name: "Node", experience_level: "senior" });
    await teamsApi.deleteSkill("sk1");

    await twoFaApi.setup();
    await twoFaApi.verifySetup({ code: "123456" });
    await twoFaApi.disable({ password: "pw", code: "123456" });
    await twoFaApi.regenerateRecoveryCodes({ password: "pw" });
    await twoFaApi.verifyRecoveryCode({ temporary_token: "t", code: "ABCD-EFGH" });

    await verificationApi.getStatus();
    await verificationApi.getIdentityStatus();
    await verificationApi.submitBusiness({ company: "Acme" });
    await verificationApi.resubmit("vr-1", new FormData());
    expect(sessionStorage.getItem("techguild_business_record_id")).toBe("vr-1");
  });

  test("taskManagementApi covers all quest, milestone, and client TM endpoints", async () => {
    await taskManagementApi.listQuests();
    await taskManagementApi.createQuestDraft({});
    await taskManagementApi.getMyWork();
    await taskManagementApi.getQuest("q1");
    await taskManagementApi.acceptQuest("q1", "a1");
    await taskManagementApi.getQuestApplications("q1");
    await taskManagementApi.acceptQuestApplication("q1", "a1");
    await taskManagementApi.rejectQuestApplication("q1", "a1");
    await taskManagementApi.withdrawQuestApplication("q1", "a1");
    await taskManagementApi.applyToQuest("q1", {});
    await taskManagementApi.publishQuest("q1");
    await taskManagementApi.rejectQuest("q1");
    await taskManagementApi.getQuestMilestones("q1");
    await taskManagementApi.createQuestMilestone("q1", {});
    await taskManagementApi.approveQuestRoadmap("q1");
    await taskManagementApi.submitQuestRoadmap("q1");
    await taskManagementApi.deleteQuestMilestone("q1", "m1");
    await taskManagementApi.getQuestMilestone("q1", "m1");
    await taskManagementApi.updateQuestMilestone("q1", "m1", {});
    await taskManagementApi.uploadQuestMilestoneAttachment("q1", "m1", new FormData());
    await taskManagementApi.approveQuestMilestone("q1", "m1");
    await taskManagementApi.fundQuestMilestone("q1", "m1", {});
    await taskManagementApi.confirmQuestMilestoneFunding("q1", "m1", {});
    await taskManagementApi.getQuestMilestonePayment("q1", "m1");
    await taskManagementApi.getQuestMilestoneRefund("q1", "m1");
    await taskManagementApi.requestQuestMilestoneRefund("q1", "m1", {});
    await taskManagementApi.releaseQuestMilestone("q1", "m1", {});
    await taskManagementApi.requestQuestMilestoneRevision("q1", "m1", {});
    await taskManagementApi.resubmitQuestMilestone("q1", "m1");
    await taskManagementApi.getQuestMilestoneRevisions("q1", "m1");
    await taskManagementApi.sendQuestMilestoneForReview("q1", "m1");
    await taskManagementApi.submitQuestMilestoneForRelease("q1", "m1");
    await taskManagementApi.getClientTaskManagementMetrics();
    await taskManagementApi.getClientQuestActivities("q1");
    await taskManagementApi.approveClientQuest("q1", {});
    await taskManagementApi.cancelClientQuestApproval("q1", {});
    await taskManagementApi.getClientQuestDashboard("q1");
    await taskManagementApi.getClientQuestMilestones("q1");
    await taskManagementApi.addClientQuestMilestone("q1", {});
    await taskManagementApi.deleteClientMilestone("m1");
    await taskManagementApi.approveClientMilestone("m1");
    await taskManagementApi.cancelClientMilestoneApproval("m1", {});
    await taskManagementApi.getClientMilestoneTasks("m1");
    await taskManagementApi.createClientMilestoneTask("m1", {});
    await taskManagementApi.updateClientTaskStatus("t1", {});
    expect(apiClient.patch).toHaveBeenCalledWith(ENDPOINTS.CLIENT_TASK_MANAGEMENT.TASK_STATUS("t1"), {});
  });

  test("profileApi, billingMethodShared, paymentMethodApi, payoutMethodApi, and razorpayPaymentsApi", async () => {
    expect(buildIndividualUpdatePayload({ headline: "Dev" }, true)).toEqual({ headline: "Dev" });
    expect(buildAgencyUpdatePayload({ agencyName: "A" }).agency_name).toBe("A");
    await profileApi.getMyProfile();
    await profileApi.deleteProfile("pw");
    await profileApi.saveIndividualProfile({ headline: "Dev" }, true);
    await profileApi.saveAgencyProfile({ agencyName: "Studio" }, false);
    await profileApi.saveClientProfile({ companyName: "Co" }, true);
    await profileApi.uploadAvatar(new Blob(["a"]));
    await profileApi.deleteAvatar();
    await profileApi.uploadLogo(new Blob(["l"]));
    await profileApi.deleteLogo();
    await profileApi.uploadResume(new Blob(["r"]));
    await profileApi.deleteResume();
    await profileApi.checkSlug("my-slug");
    await profileApi.getPoints({ token: "pt" });
    await profileApi.exportProfile();
    await profileApi.getPublicProfile("my-slug");

    expect(extractBackendErrorMessage({ data: { errors: [{ msg: "Err1" }] } })).toBe("Err1");
    expect(extractBackendErrorMessage({ data: { detail: [{ msg: "Det1" }] } })).toBe("Det1");
    expect(extractBackendErrorMessage({ data: "Raw str" })).toBe("Raw str");
    expect(extractBackendErrorMessage(null, "Fallback")).toBe("Fallback");
    updateLocalSettings("client", { payoutSchedule: "weekly", taxId: "TAX1" });
    expect(readStoredSettings("client").payoutSchedule).toBe("weekly");
    expect(getCachedStoredSettings("client").taxId).toBe("TAX1");

    await apiClient.get.mockRejectedValueOnce(new Error("Boom"));
    await expect(fetchMethodsWithErrorPropagation("client", "/bad")).rejects.toThrow("Boom");

    await paymentMethodApi.getSettings();
    await paymentMethodApi.updateSettings({ taxId: "T2" });
    await paymentMethodApi.saveActiveMethod({ id: "pm1", category: "upi", isPrimary: true });
    await paymentMethodApi.setPrimaryMethod("pm1");
    await paymentMethodApi.deleteMethod("pm1");
    await paymentMethodApi.getBillingHistory();
    await paymentMethodApi.initiateVerification({ method: "upi" });
    expect(await paymentMethodApi.verifyMethod({ method: "upi", upi: { upiId: "ok@upi" }, upiSecondsLeft: 30 })).toMatchObject({ verified: true });

    await payoutMethodApi.getSettings();
    await payoutMethodApi.updateSettings({ payoutSchedule: "monthly" });
    await payoutMethodApi.saveActiveMethod({ id: "po1", category: "bank", isPrimary: true });
    await payoutMethodApi.setPrimaryMethod("po1");
    await payoutMethodApi.deleteMethod("po1");
    await payoutMethodApi.getBillingHistory();
    await payoutMethodApi.initiateVerification({ method: "bank" });
    expect(
      await payoutMethodApi.verifyMethod({
        method: "bank",
        bank: { accountHolder: "A", accountNumber: "123456789", ifscCode: "HDFC0001234", bankName: "HDFC" },
      })
    ).toMatchObject({ verified: true });

    apiClient.post.mockRejectedValueOnce({ data: { detail: "Server denied" } });
    expect(
      await submitLiveVerification({ endpoint: "/v1/pay", payload: {}, methodInput: { method: "upi", upi: { upiId: "a@b" } }, fallbackErrorMessage: "Fail" })
    ).toEqual({ verified: false, live: true, returnToForm: true, message: "Server denied" });

    await razorpayPaymentsApi.getBillingSettings();
    await razorpayPaymentsApi.listClientPaymentMethods();
    await razorpayPaymentsApi.addClientPaymentMethod({});
    await razorpayPaymentsApi.deleteClientPaymentMethod("1");
    await razorpayPaymentsApi.setPrimaryClientPaymentMethod("1");
    await razorpayPaymentsApi.listPayoutMethods();
    await razorpayPaymentsApi.addPayoutMethod({});
    await razorpayPaymentsApi.deletePayoutMethod("1");
    await razorpayPaymentsApi.setPrimaryPayoutMethod("1");
    await razorpayPaymentsApi.getWallet();
    await razorpayPaymentsApi.listWalletTransactions();
    await razorpayPaymentsApi.requestWithdrawal({ amount: 100, payout_method_id: "1" });
    await razorpayPaymentsApi.listWithdrawals();
    await razorpayPaymentsApi.getWithdrawal("wd1");
    await razorpayPaymentsApi.fundMilestone("q1", "m1");
    await razorpayPaymentsApi.confirmMilestoneFunding("q1", "m1", { razorpay_payment_id: "p", razorpay_order_id: "o", razorpay_signature: "s" });
    await razorpayPaymentsApi.getMilestonePayment("q1", "m1");
    await razorpayPaymentsApi.releaseMilestone("q1", "m1", { note: "ok" });
    await razorpayPaymentsApi.requestMilestoneRefund("q1", "m1", { reason: "r" });
    await razorpayPaymentsApi.getMilestoneRefund("q1", "m1");

    expect(() => triggerReceiptDownload({ id: "TX-10", project: "App" }, "customer")).not.toThrow();
  });
});
