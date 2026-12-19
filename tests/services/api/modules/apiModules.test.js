import { apiClient, BASE_URL } from "@/services/api/apiClient";
import { ENDPOINTS } from "@/services/api/endpoints";
import { authApi } from "@/services/api/modules/authApi";
import { applicationsApi } from "@/services/api/modules/applicationsApi";
import { communicationApi } from "@/services/api/modules/communicationApi";
import { contractsApi } from "@/services/api/modules/contractsApi";
import { milestonesApi } from "@/services/api/modules/milestonesApi";
import { oauthApi } from "@/services/api/modules/oauthApi";
import { partyApi, getPartyApiError, getMissingFieldsMessage } from "@/services/api/modules/partyApi";
import {
  profileApi,
  buildClientCreatePayload,
  buildClientUpdatePayload,
  buildIndividualCreatePayload,
  buildAgencyCreatePayload,
  normalizeMyProfile,
} from "@/services/api/modules/profileApi";
import { projectsApi } from "@/services/api/modules/projectsApi";
import { questsApi } from "@/services/api/modules/questsApi";
import { settingsApi } from "@/services/api/modules/settingsApi";
import { submissionsApi } from "@/services/api/modules/submissionsApi";
import { taskManagementApi } from "@/services/api/modules/taskManagementApi";
import { teamsApi } from "@/services/api/modules/teamsApi";
import { twoFaApi } from "@/services/api/modules/twoFaApi";
import { verificationApi } from "@/services/api/modules/verificationApi";

describe("API service modules", () => {
  beforeEach(() => {
    jest.spyOn(apiClient, "get").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "post").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "put").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "patch").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "delete").mockResolvedValue({ ok: true });
    jest.spyOn(apiClient, "upload").mockResolvedValue({ ok: true });
  });

  test("authApi sends expected endpoints and payloads", async () => {
    await authApi.loginUser({ email: "a@b.com", password: "pw" });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.LOGIN, {
      email: "a@b.com",
      password: "pw",
    });

    await authApi.registerUser({
      first_name: "A",
      last_name: "B",
      email: "a@b.com",
      password: "pw",
    });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.REGISTER, {
      first_name: "A",
      last_name: "B",
      email: "a@b.com",
      password: "pw",
    });

    await authApi.resetPassword({ token: "tok1", new_password: "newpassword" });
    expect(apiClient.post).toHaveBeenCalledWith(
      ENDPOINTS.AUTH.RESET_PASSWORD,
      { token: "tok1", new_password: "newpassword" },
      { params: { token: "tok1" } }
    );

    await authApi.verifyEmail("tok2");
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.AUTH.VERIFY_EMAIL, {
      params: { token: "tok2" },
    });

    localStorage.setItem("techguild_refresh_token", "rt-1");
    await authApi.logoutUser();
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.LOGOUT, {
      refresh_token: "rt-1",
    });

    await authApi.setAccountType({ account_type: "client", token: "tok3" });
    expect(apiClient.post).toHaveBeenCalledWith(
      ENDPOINTS.AUTH.ACCOUNT_TYPE,
      { account_type: "client" },
      { headers: { Authorization: "Bearer tok3" } }
    );
  });

  test("applicationsApi, contractsApi, milestonesApi, submissionsApi call documented routes", async () => {
    await applicationsApi.getMyApplications();
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.APPLICATIONS.MY);

    await applicationsApi.applyForProject("p1", {
      cover_letter: "hi",
      proposed_budget: 5000,
      currency: "INR",
      estimated_duration: "2 weeks",
    });
    expect(apiClient.post).toHaveBeenCalledWith(
      ENDPOINTS.APPLICATIONS.APPLY("p1"),
      expect.objectContaining({ cover_letter: "hi", proposed_budget: 5000 })
    );

    await contractsApi.getContractById({ _id: "c-99" });
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.CONTRACTS.DETAIL("c-99"));

    await contractsApi.signContract({ id: "c-100" }, "sig-data");
    expect(apiClient.put).toHaveBeenCalledWith(ENDPOINTS.CONTRACTS.SIGN("c-100"), {
      signature: "sig-data",
    });

    await milestonesApi.submitMilestone("m-1", {
      deliverable_url: "https://example.com",
      notes: "done",
    });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.MILESTONES.SUBMIT("m-1"), {
      deliverable_url: "https://example.com",
      notes: "done",
    });

    await submissionsApi.approveSubmission("s-1", "Looks good");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.SUBMISSIONS.APPROVE("s-1"), {
      message: "Looks good",
    });
  });

  test("communicationApi encodes channel IDs and uploads FormData", async () => {
    await communicationApi.getChannelMessages("chan/1", { limit: 20 });
    expect(apiClient.get).toHaveBeenCalledWith("/v1/communication/channels/chan%2F1/messages", {
      params: { limit: 20 },
    });

    const file = new Blob(["hi"], { type: "text/plain" });
    await communicationApi.uploadChannelFile("c1", file);
    expect(apiClient.upload).toHaveBeenCalledWith(
      ENDPOINTS.COMMUNICATION.CHANNEL_FILES("c1"),
      expect.any(FormData)
    );
  });

  test("oauthApi constructs correct login URLs and callback requests", async () => {
    expect(oauthApi.getGoogleLoginUrl()).toBe(`${BASE_URL}${ENDPOINTS.OAUTH.GOOGLE_LOGIN}`);
    expect(oauthApi.getGithubLoginUrl()).toBe(`${BASE_URL}${ENDPOINTS.OAUTH.GITHUB_LOGIN}`);

    await oauthApi.handleGoogleCallback("c1", "s1");
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.OAUTH.GOOGLE_CALLBACK, {
      params: { code: "c1", state: "s1" },
    });
  });

  test("partyApi helpers handle RFC 7807 errors and missing fields", async () => {
    expect(getPartyApiError({ data: { detail: "Party full" } })).toBe("Party full");
    expect(getPartyApiError({ data: { errors: [{ message: "Invalid UUID" }] } })).toBe(
      "Invalid UUID"
    );
    expect(getPartyApiError({ title: "Conflict" })).toBe("Conflict");
    expect(getPartyApiError({}, "Fallback")).toBe("Fallback");

    expect(getMissingFieldsMessage({ id: "1", name: "" }, ["id", "name"], "Party")).toMatch(
      /did not return \[name\]/
    );
    expect(getMissingFieldsMessage({ id: "1", name: "Alpha" }, ["id", "name"], "Party")).toBeNull();

    await partyApi.getAvailableParties({ search: "ui", page: 2, limit: 10 });
    expect(apiClient.get).toHaveBeenCalledWith("/v1/parties/available?search=ui&page=2&limit=10");
  });

  test("profileApi builders emit strict allowlisted payloads and normalize envelopes", async () => {
    const clientCreate = buildClientCreatePayload({
      companyName: "Acme",
      website: "https://acme.test",
      projectTypes: "Web, Mobile",
      extraSecretField: "should-drop",
    });
    expect(clientCreate).toHaveProperty("company_name", "Acme");
    expect(clientCreate).toHaveProperty("project_types", ["Web", "Mobile"]);
    expect(clientCreate).not.toHaveProperty("extraSecretField");

    const clientPatch = buildClientUpdatePayload({ companyName: "Acme 2" }, true);
    expect(clientPatch).toEqual({ company_name: "Acme 2" });

    const individualCreate = buildIndividualCreatePayload({
      skills: "React, Node",
      tools: ["Git"],
      dob: "1998-01-01",
    });
    expect(individualCreate.skills).toEqual(["React", "Node"]);
    expect(individualCreate.tools_technologies).toEqual(["Git"]);
    expect(individualCreate.date_of_birth).toBe("1998-01-01");

    const agencyCreate = buildAgencyCreatePayload({
      agencyName: "Studio X",
      services: "UI/UX",
    });
    expect(agencyCreate.agency_name).toBe("Studio X");
    expect(agencyCreate.services_offered).toEqual(["UI/UX"]);

    expect(
      normalizeMyProfile({ data: { account_type: "client", client: { company_name: "Acme" } } })
    ).toEqual({
      account_type: "client",
      individual: null,
      client: { company_name: "Acme" },
      agency: null,
    });

    await profileApi.getProfile({ token: "probe-tok" });
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.PROFILE.BASE, {
      headers: { Authorization: "Bearer probe-tok" },
    });
  });

  test("projectsApi.createProject preserves normalized fields over raw input", async () => {
    await projectsApi.createProject({
      title: "  My Project  ",
      description: "  Details  ",
      skills: "React, Node",
      max_applications: "15",
      application_deadline: "2027-01-10",
    });

    const sentPayload = apiClient.post.mock.calls[0][1];
    expect(sentPayload.title).toBe("My Project");
    expect(sentPayload.description).toBe("Details");
    expect(sentPayload.required_skills).toEqual(["React", "Node"]);
    expect(sentPayload.max_applications).toBe(15);
    expect(sentPayload.application_deadline).toMatch(/^2027-01-10T/);
  });

  test("questsApi, settingsApi, taskManagementApi, teamsApi, twoFaApi, verificationApi", async () => {
    await questsApi.rejectQuest("q1", "Scope changed");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.QUESTS.REJECT("q1"), {
      reason: "Scope changed",
    });

    await questsApi.acceptApplication("q1", "a1");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.QUESTS.ACCEPT_APPLICATION("q1", "a1"));

    await settingsApi.updatePrivacySettings({ profile_visibility: "private" });
    expect(apiClient.patch).toHaveBeenCalledWith(ENDPOINTS.SETTINGS.PRIVACY, {
      profile_visibility: "private",
    });

    await taskManagementApi.getClientActiveQuests();
    expect(apiClient.get).toHaveBeenCalledWith(ENDPOINTS.CLIENT_TASK_MANAGEMENT.ACTIVE_QUESTS);

    await teamsApi.leaveTeam("t1", "Moving on");
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.TEAMS.LEAVE("t1"), {
      reason: "Moving on",
    });

    await twoFaApi.verifyLogin({ temporary_token: "tmp", code: "123456" });
    expect(apiClient.post).toHaveBeenCalledWith(ENDPOINTS.AUTH.TWO_FA.VERIFY_LOGIN, {
      temporary_token: "tmp",
      code: "123456",
    });

    await expect(verificationApi.resubmit("", {})).rejects.toThrow(/required/i);

    apiClient.upload.mockResolvedValueOnce({ verification_record_id: "ver-99" });
    await verificationApi.submitIdentity({ doc_type: "pan", meta: { verified: true } });
    expect(sessionStorage.getItem("techguild_identity_record_id")).toBe("ver-99");
    expect(localStorage.getItem("techguild_verification_record_id")).toBe("ver-99");
  });
});
