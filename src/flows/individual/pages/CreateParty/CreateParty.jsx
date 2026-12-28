// [TechGuild Update: 13-10-2026] Create Party wizard — 5-step flow (Figma "Party 1"-"Party 5", nodes 193:5035/193:3335/193:4571/193:4051/193:3742)
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Stepper, Cards, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { profileApi } from "@/services/api/modules/profileApi";
import PartySummary from "./PartySummary";
import PartyDetailsStep from "./steps/PartyDetailsStep";
import {
  validateDescription,
  validateName,
  validateTag,
} from "./partyValidators";
import InviteMembersStep from "./steps/InviteMembersStep";
import PositionsStep from "./steps/PositionsStep";
import ReviewStep from "./steps/ReviewStep";
import SuccessStep from "./steps/SuccessStep";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { showSnackbar } from "@/store";
import { ScrollArea, BackLink } from "@/flows/shared/party/PartyUi";
import "./createparty.css";
import { COLORS } from "@/constants";

const { HEADER, STEPS, ACTIONS, VALIDATION } = APP_STRINGS.CREATE_PARTY;

const PANEL_ICONS = {
  details: "Files",
  members: "Users",
  skills: "Briefcase",
  review: "FileText",
  success: "Shield",
};

const PANEL_TITLES = {
  details: APP_STRINGS.CREATE_PARTY.DETAILS.CARD_TITLE,
  members: APP_STRINGS.CREATE_PARTY.MEMBERS.CARD_TITLE,
  skills: APP_STRINGS.CREATE_PARTY.POSITIONS.CARD_TITLE,
  review: APP_STRINGS.CREATE_PARTY.REVIEW.CARD_TITLE,
  success: "",
};

const PANEL_SUBS = {
  details: APP_STRINGS.CREATE_PARTY.DETAILS.CARD_SUBTITLE,
  members: APP_STRINGS.CREATE_PARTY.MEMBERS.CARD_SUBTITLE,
  skills: APP_STRINGS.CREATE_PARTY.POSITIONS.CARD_SUBTITLE,
  review: APP_STRINGS.CREATE_PARTY.REVIEW.CARD_SUBTITLE,
  success: "",
};

const DRAFT_STORAGE_KEY = "techguild_party_draft";

const EMPTY_DRAFT = {
  name: "",
  tag: "",
  description: "",
  categories: [],
  logo: null,
  invited: [],
  positions: [],
};

function loadSavedDraft() {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return EMPTY_DRAFT;
    const parsed = JSON.parse(raw);
    return { ...EMPTY_DRAFT, ...parsed, logo: null };
  } catch {
    return EMPTY_DRAFT;
  }
}

export default function CreateParty() {
  const navigate = useNavigate();
  const { step: stepParam } = useParams();
  const dispatch = useDispatch();
  const { user } = useAuth();

  const leadName =
    user?.full_name || user?.name || user?.username || user?.email || "You";
  const leadHandle = user?.username
    ? `@${String(user.username).replace(/^@/, "")}`
    : user?.slug
      ? `@${String(user.slug).replace(/^@/, "")}`
      : user?.email || "";
  const currentUserId = user?.id || user?.user_id || "";

  const [draft, setDraft] = useState(loadSavedDraft);
  const [errors, setErrors] = useState({});
  const [tagAvailable, setTagAvailable] = useState(null);
  const [submissionId, setSubmissionId] = useState(null);
  const [createdPartyId, setCreatedPartyId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const goToStep = useCallback(
    (id) => navigate(`/party-formation/create/${id}`),
    [navigate],
  );

  const requestedIndex = Math.max(
    0,
    STEPS.findIndex((s) => s.id === (stepParam || STEPS[0].id)),
  );

  /**
   * Step 5 is terminal: it must only render after an actual submit, otherwise a
   * hand-typed /party-formation/create/success deep link would show a fake
   * confirmation. Redirect back to review instead of rendering it.
   */
  const blocked =
    STEPS[requestedIndex].id === "success" && !submissionId;
  const currentIndex = blocked ? STEPS.length - 2 : requestedIndex;
  const current = STEPS[currentIndex];

  useEffect(() => {
    if (blocked) goToStep(STEPS[currentIndex].id);
  }, [blocked, currentIndex, goToStep]);

  const update = (key, value) => {
    setDraft((d) => ({
      ...d,
      [key]: typeof value === "function" ? value(d[key]) : value,
    }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const validateStep = (id) => {
    const next = {};
    let firstError = null;
    if (id === "details") {
      if (!draft.name.trim()) {
        next.name = VALIDATION.NAME_REQUIRED;
        firstError = firstError || VALIDATION.NAME_REQUIRED;
      } else {
        const nameErr = validateName(draft.name);
        if (nameErr) {
          next.name = nameErr;
          firstError = firstError || nameErr;
        }
      }

      if (!draft.tag.trim()) {
        next.tag = VALIDATION.TAG_REQUIRED;
        firstError = firstError || VALIDATION.TAG_REQUIRED;
      } else {
        const tagErr = validateTag(draft.tag);
        if (tagErr) {
          next.tag = tagErr;
          firstError = firstError || tagErr;
        } else if (tagAvailable === false) {
          const takenErr = "This party tag is already taken.";
          next.tag = takenErr;
          firstError = firstError || takenErr;
        }
      }

      if (!draft.description.trim()) {
        next.description = VALIDATION.DESCRIPTION_REQUIRED;
        firstError = firstError || VALIDATION.DESCRIPTION_REQUIRED;
      } else {
        const descErr = validateDescription(draft.description);
        if (descErr) {
          next.description = descErr;
          firstError = firstError || descErr;
        }
      }

      if (!draft.categories.length) {
        next.category = VALIDATION.CATEGORY_REQUIRED;
        firstError = firstError || VALIDATION.CATEGORY_REQUIRED;
      }
    }
    if (id === "members") {
      const invalidInvite = draft.invited.find((m) => !isPartyUuid(m.id));
      if (invalidInvite) {
        const msg = "One or more invited members do not have a valid User UUID.";
        next.members = msg;
        firstError = msg;
      }
    }
    if (id === "skills" && draft.positions.length === 0) {
      next.skills = VALIDATION.POSITIONS_REQUIRED;
      firstError = VALIDATION.POSITIONS_REQUIRED || "Add at least one position to continue.";
    }
    setErrors(next);
    return firstError;
  };

  const handleNext = () => {
    const errorMsg = validateStep(current.id);
    if (errorMsg) {
      dispatch(showSnackbar({ message: errorMsg, type: "error" }));
      return;
    }
    if (currentIndex < STEPS.length - 2) goToStep(STEPS[currentIndex + 1].id);
  };

  const handleSubmit = async () => {
    const detailsError = validateStep("details");
    if (detailsError) {
      dispatch(showSnackbar({ message: detailsError, type: "error" }));
      goToStep("details");
      return;
    }
    const membersError = validateStep("members");
    if (membersError) {
      dispatch(showSnackbar({ message: membersError, type: "error" }));
      goToStep("members");
      return;
    }
    const skillsError = validateStep("skills");
    if (skillsError) {
      dispatch(showSnackbar({ message: skillsError, type: "error" }));
      goToStep("skills");
      return;
    }

    setSubmitting(true);
    try {
      const slug = draft.tag.trim().replace(/^@/, "");
      let resolvedLogoUrl = typeof draft.logo === "string" ? draft.logo : "";
      if (draft.logo instanceof File) {
        try {
          const uploadRes = await profileApi.uploadLogo(draft.logo);
          resolvedLogoUrl = uploadRes?.logo_url || uploadRes?.data?.logo_url || "";
        } catch {
          resolvedLogoUrl = "";
        }
      }

      const res = await partyApi.createParty({
        name: draft.name.trim(),
        slug,
        description: draft.description.trim(),
        logo_url: resolvedLogoUrl || "",
        banner_url: "",
        is_hiring: true,
      });

      const created = res?.data?.party ?? res?.party ?? res?.data ?? res;
      const partyId = created?.id || created?._id || "";

      if (isPartyUuid(partyId)) {
        const inviteCalls = draft.invited.map((m) =>
          partyApi.inviteMember(partyId, {
            user_id: m.id,
            message: m.message || "",
          }),
        );
        const uniqueSkills = Array.from(
          new Set(
            draft.positions
              .flatMap((p) => (Array.isArray(p.skills) ? p.skills : []))
              .map((s) => String(s).trim())
              .filter(Boolean),
          ),
        );
        const skillCalls = uniqueSkills.map((skill_name) =>
          partyApi.addSkill(partyId, { skill_name, experience_level: "mid" }),
        );

        const followUps = await Promise.allSettled([...inviteCalls, ...skillCalls]);
        const failedCount = followUps.filter((r) => r.status === "rejected").length;
        if (failedCount > 0) {
          dispatch(
            showSnackbar({
              message: `Party created, but ${failedCount} invite/skill request(s) could not be saved.`,
              type: "warning",
            }),
          );
        }
      }

      setCreatedPartyId(partyId);
      setSubmissionId(partyId || slug);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        /* storage unavailable */
      }
      dispatch(showSnackbar({ message: "Party created successfully.", type: "success" }));
      goToStep("success");
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to create party."), type: "error" }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveDraft = () => {
    try {
      const { logo: _logo, ...serializable } = draft;
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      /* storage unavailable */
    }
    dispatch(showSnackbar({ message: "Draft saved locally.", type: "success" }));
  };

  const handleCancel = () => navigate("/party-formation");

  const submittedOn = useMemo(() => {
    if (!submissionId) return null;
    return new Date().toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [submissionId]);

  const isSuccess = current.id === "success";
  const leadRoute = createdPartyId
    ? `/party-formation/lead?partyId=${encodeURIComponent(createdPartyId)}`
    : "/party-formation/lead";

  return (
    <DashboardLayout searchPlaceholder={HEADER.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="cp-page">
          {/* ---------------- Back + header actions ---------------- */}
          <BackLink label={HEADER.BACK} onClick={() => navigate("/party-formation")} />

          <div className="cp-head">
            <div className="cp-head__text">
              <h1 className="cp-head__title">{HEADER.TITLE}</h1>
              <p className="cp-head__sub">{HEADER.SUBTITLES[current.id]}</p>
            </div>

            {!isSuccess && (
              <div className="cp-head__actions">
                <SecondaryButton
                  className="cp-head__ghost"
                  text={HEADER.SAVE_DRAFT}
                  onClick={handleSaveDraft}
                />
                <SecondaryButton
                  className="cp-head__ghost"
                  text={HEADER.CANCEL}
                  onClick={handleCancel}
                />
              </div>
            )}
          </div>

          {/* ---------------- Stepper ---------------- */}
          <Stepper
            className="cp-stepper"
            steps={STEPS}
            currentStep={currentIndex + 1}
            allowClick
            onStepClick={(_, s) => {
              if (s.id === "success") return;
              const target = STEPS.findIndex((x) => x.id === s.id);
              if (target <= currentIndex) goToStep(s.id);
            }}
          />

          {/* ---------------- Body ---------------- */}
          <div className="cp-layout">
            <div className="cp-layout__main">
              <Cards
                variant="base"
                className="cp-panel"
                radius="md"
                bg="rgba(255,255,255,0.6)"
                border="1px solid #e7edf8"
                padding={isSuccess ? "0" : "28px"}
              >
                {!isSuccess && (
                  <div className="cp-panel__head">
                    <span className="cp-panel__icon">
                      <Icon
                        name={PANEL_ICONS[current.id]}
                        size={ICON_SIZES.LG}
                        color={COLORS.brandBlue}
                        stroke={COLORS.brandBlue}
                      />
                    </span>
                    <div>
                      <h2 className="cp-panel__title">{PANEL_TITLES[current.id]}</h2>
                      <p className="cp-panel__sub">{PANEL_SUBS[current.id]}</p>
                    </div>
                  </div>
                )}

                <div className={isSuccess ? "cp-panel--flush" : "cp-panel__body"}>
                  {current.id === "details" && (
                    <PartyDetailsStep
                      draft={draft}
                      update={update}
                      errors={errors}
                      onContinue={handleNext}
                      onTagAvailabilityChange={setTagAvailable}
                    />
                  )}
                  {current.id === "members" && (
                    <InviteMembersStep
                      draft={draft}
                      update={update}
                      leadName={leadName}
                      currentUserId={currentUserId}
                    />
                  )}
                  {current.id === "skills" && <PositionsStep draft={draft} update={update} />}
                  {current.id === "review" && (
                    <ReviewStep
                      draft={draft}
                      goToStep={goToStep}
                      leadName={leadName}
                      leadHandle={leadHandle}
                    />
                  )}
                  {current.id === "success" && (
                    <SuccessStep
                      draft={draft}
                      submissionId={submissionId}
                      onViewParty={() => navigate(leadRoute)}
                      onGoToManagement={() => navigate(leadRoute)}
                    />
                  )}
                </div>
              </Cards>

              {/* ---------------- Footer ---------------- */}
              {!isSuccess && current.id !== "details" && (
                <div className="cp-footer">
                  <SecondaryButton
                    className="cp-footer__back"
                    text={ACTIONS.BACK}
                    icon={
                      <Icon name="ArrowLeft" size={ICON_SIZES.SM} color={COLORS.gray700} stroke={COLORS.gray700} />
                    }
                    iconPosition="left"
                    disabled={currentIndex === 0 || submitting}
                    onClick={() => goToStep(STEPS[Math.max(0, currentIndex - 1)].id)}
                  />

                  <div className="cp-footer__right">
                    <SecondaryButton
                      className="cp-footer__draft"
                      text={HEADER.SAVE_DRAFT}
                      disabled={submitting}
                      onClick={handleSaveDraft}
                    />
                    {current.id === "review" ? (
                      <PrimaryButton
                        className="cp-footer__next"
                        text={ACTIONS.SUBMIT}
                        loading={submitting}
                        icon={
                          <Icon
                            name="ArrowRight"
                            size={ICON_SIZES.SM}
                            color={COLORS.white}
                            stroke={COLORS.white}
                          />
                        }
                        iconPosition="right"
                        onClick={handleSubmit}
                      />
                    ) : (
                      <PrimaryButton
                        className="cp-footer__next"
                        text={ACTIONS.CONTINUE}
                        icon={
                          <Icon
                            name="ArrowRight"
                            size={ICON_SIZES.SM}
                            color={COLORS.white}
                            stroke={COLORS.white}
                          />
                        }
                        iconPosition="right"
                        onClick={handleNext}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ---------------- Right rail ---------------- */}
            <aside className="cp-layout__rail">
              <PartySummary
                step={currentIndex + 1}
                draft={draft}
                leadName={leadName}
                submissionId={{ submittedOn }}
              />
            </aside>
          </div>
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
