// [TechGuild Update: 14-10-2026] Delete Party — lead-only confirmation wired to DELETE /v1/parties/{party_id}.
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, SecondaryButton, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { ScrollArea } from "@/flows/shared/party/PartyUi";
import {
  extractSelfIdentity,
  getInitials,
  normalizePartyRecord,
  resolvePartyMembers,
} from "@/flows/individual/pages/JoinParty/partyData";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { profileApi } from "@/services/api/modules/profileApi";
import { verificationApi } from "@/services/api/modules/verificationApi";
import { showSnackbar } from "@/store";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { PartyIdentityCard, ActionFooter } from "./PartyExit";
import { DELETION_STEPS, DELETES, KEEPS } from "./partyExitData";
import "./partypexit.css";
import { COLORS } from "@/constants";

const D = APP_STRINGS.PARTY_DELETE;
const { ELIGIBILITY: EL, CONSENT } = D;

const STEP_TONE = { red: "#dc2626", amber: "#d97706", blue: "#2563eb", green: "#16a34a" };

/** 2×2 grid of deletion gates driven by real party state. */
function EligibilityGrid({ eligibility }) {
  const met = eligibility.filter((c) => c.met).length;

  return (
    <Cards
      variant="base"
      className="px-card"
      radius="md"
      bg="rgba(255,255,255,0.6)"
      border="1px solid #e7edf6"
      padding="24px 28px"
    >
      <header className="px-card__head">
        <h3 className="px-card__title">
          <Icon name="CircleQuestionMark" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          {EL.TITLE}
        </h3>
        <span className="px-chip px-chip--count">
          {EL.COUNT.replace("{met}", String(met)).replace("{total}", String(eligibility.length))}
        </span>
      </header>
      <p className="px-section__hint">{EL.HINT}</p>

      <div className="px-eligibility">
        {eligibility.map((c) => (
          <div key={c.key} className={`px-elig ${c.met ? "is-met" : "is-unmet"}`}>
            <Icon
              name={c.met ? "CircleCheck" : "Circle"}
              size={ICON_SIZES.SM}
              color={c.met ? "#16a34a" : "#94a3b8"}
              stroke={c.met ? "#16a34a" : "#94a3b8"}
            />
            <span>
              <b>{c.label}</b>
              <em>{c.note}</em>
            </span>
          </div>
        ))}
      </div>

      <div className="px-note px-note--danger">
        <Icon name="ShieldAlert" size={ICON_SIZES.SM} color={COLORS.red} stroke={COLORS.red} />
        <span>{EL.NOTE}</span>
      </div>
    </Cards>
  );
}

/** How deletion proceeds — 4 numbered steps beside the deleted/kept lists. */
function DeletionExplainer() {
  return (
    <div className="px-explainer">
      <Cards
        variant="base"
        className="px-card"
        radius="md"
        bg="rgba(255,255,255,0.6)"
        border="1px solid #e7edf6"
        padding="24px 28px"
      >
        <h3 className="px-card__title">{D.HOW_IT_WORKS}</h3>
        <ol className="px-steps">
          {DELETION_STEPS.map((s) => (
            <li key={s.n} className="px-step">
              <span className="px-step__n" style={{ backgroundColor: STEP_TONE[s.tone] }}>
                {s.n}
              </span>
              <span>
                <b>{s.label}</b>
                <em>{s.desc}</em>
              </span>
            </li>
          ))}
        </ol>
      </Cards>

      <Cards
        variant="base"
        className="px-card"
        radius="md"
        bg="rgba(255,255,255,0.6)"
        border="1px solid #e7edf6"
        padding="24px 28px"
      >
        <h3 className="px-card__title">{D.DELETES}</h3>
        <ul className="px-list">
          {DELETES.map((t) => (
            <li key={t} className="px-list__item px-list__item--bad">
              <Icon name="X" size={ICON_SIZES.XS} color={COLORS.red} stroke={COLORS.red} />
              {t}
            </li>
          ))}
        </ul>

        <h3 className="px-card__title px-card__title--gap">{D.KEEPS}</h3>
        <ul className="px-list">
          {KEEPS.map((t) => (
            <li key={t} className="px-list__item px-list__item--good">
              <Icon name="Check" size={ICON_SIZES.XS} color={COLORS.green} stroke={COLORS.green} strokeWidth={3} />
              {t}
            </li>
          ))}
        </ul>
      </Cards>
    </div>
  );
}

/** Real roster affected by deletion. */
function ConsentPanel({ members }) {
  return (
    <Cards
      variant="base"
      className="px-card"
      radius="md"
      bg="rgba(255,255,255,0.6)"
      border="1px solid #e7edf6"
      padding="24px 28px"
    >
      <h3 className="px-card__title">
        <Icon name="ClipboardList" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
        {CONSENT.TITLE}
      </h3>
      <p className="px-section__hint">
        {CONSENT.HINT.replace("{all}", CONSENT.ALL)}
      </p>

      {members.length === 0 ? (
        <p className="px-section__hint" style={{ marginTop: "12px" }}>
          No additional members in this party.
        </p>
      ) : (
        <div className="px-consent">
          {members.map((m) => (
            <div key={m.id} className={`px-consent__card ${m.auto ? "is-auto" : ""}`}>
              <span className="px-avatar px-avatar--lg" style={{ backgroundColor: m.color }}>
                {m.initials}
              </span>
              <span className="px-consent__name">{m.name}</span>
              <span className="px-consent__role">{m.role}</span>
              <span className={`px-consent__state ${m.auto ? "is-auto" : ""}`}>
                {m.auto ? EL.AUTO_APPROVED : EL.WILL_BE_NOTIFIED}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="px-note">
        <Icon name="Clock" size={ICON_SIZES.SM} color={COLORS.amberDark} stroke={COLORS.amberDark} />
        <span>{CONSENT.NOTE}</span>
      </div>
    </Cards>
  );
}

export default function PartyDelete() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [searchParams] = useSearchParams();
  const queryPartyId = searchParams.get("partyId") || "";

  const [loading, setLoading] = useState(true);
  const [party, setParty] = useState(null);
  const [members, setMembers] = useState([]);
  const [activeQuestsCount, setActiveQuestsCount] = useState(0);
  const [leadVerified, setLeadVerified] = useState(false);
  const [typed, setTyped] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    async function load() {
      try {
        let targetId = isPartyUuid(queryPartyId) ? queryPartyId : "";
        let initialRecord = null;
        if (!targetId) {
          const myRes = await partyApi.getMyParties();
          const myList = myRes?.data?.parties ?? myRes?.parties ?? myRes?.data ?? [];
          if (Array.isArray(myList) && myList.length > 0) {
            initialRecord = myList[0];
            targetId = initialRecord?.id || initialRecord?._id || "";
          }
        }
        if (!active) return;

        if (!isPartyUuid(targetId)) {
          setParty(null);
          setMembers([]);
          setLoading(false);
          return;
        }

        const [detailRes, membersRes, questsRes, verificationRes, profileRes] = await Promise.allSettled([
          partyApi.getPartyById(targetId),
          partyApi.getPartyMembers(targetId),
          partyApi.getActiveQuests(),
          verificationApi.getStatus(),
          profileApi.getProfile(),
        ]);
        if (!active) return;

        const selfIdentity = extractSelfIdentity({
          user,
          token,
          profileResponse: profileRes.status === "fulfilled" ? profileRes.value : null,
        });

        // Treat 400 "verification record not found" cleanly as unverified
        if (verificationRes.status === "fulfilled") {
          const vData = verificationRes.value?.data ?? verificationRes.value ?? {};
          const vState = String(vData?.status ?? vData?.verification_status ?? "").toLowerCase();
          setLeadVerified(
            Boolean(
              vData?.is_verified === true ||
                vData?.verified === true ||
                vState === "approved" ||
                vState === "verified",
            ),
          );
        } else {
          setLeadVerified(false);
        }

        const rawParty = detailRes.status === "fulfilled" ? detailRes.value : initialRecord;
        const normalized = normalizePartyRecord(rawParty);
        if (!normalized) {
          setParty(null);
          setLoading(false);
          return;
        }

        const qList =
          questsRes.status === "fulfilled"
            ? (questsRes.value?.data?.quests ?? questsRes.value?.quests ?? questsRes.value?.data ?? [])
            : [];
        const qCount = Array.isArray(qList) ? qList.length : normalized.activeQuests || 0;
        setActiveQuestsCount(qCount);

        const mList =
          membersRes.status === "fulfilled"
            ? (membersRes.value?.data?.members ?? membersRes.value?.members ?? membersRes.value?.data ?? [])
            : [];
        const rawMembers = Array.isArray(mList) && mList.length > 0 ? mList : normalized.roster;

        setParty({
          id: normalized.id,
          name: normalized.name,
          initials: normalized.initials,
          color: normalized.avatarColor,
          verified: normalized.verified,
          active: normalized.active,
          members: normalized.members || rawMembers.length,
          activeQuests: qCount,
          created: normalized.createdDate || normalized.since,
        });

        const resolvedMembers = await resolvePartyMembers({
          rawMembers,
          selfIdentity,
          fetchPublicProfile: (slug) => profileApi.getPublicProfile(slug),
        });
        if (!active) return;

        setMembers(
          resolvedMembers.map((m) => ({
            id: m.id || m.user_id || m.name,
            name: m.isYou ? "You" : m.name,
            initials: getInitials(m.name, "PM"),
            color: COLORS.brandBlue,
            role: m.position || m.role,
            auto: m.isLead || m.isYou,
          })),
        );
      } catch (err) {
        if (active) {
          dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to load party."), type: "error" }));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [queryPartyId, user, token, dispatch]);

  const eligibility = useMemo(
    () => [
      {
        key: "quests",
        label: "No active quests",
        note: `${activeQuestsCount} ongoing quest${activeQuestsCount === 1 ? "" : "s"} found`,
        met: activeQuestsCount === 0,
      },
      {
        key: "payments",
        label: "No pending payments",
        note: activeQuestsCount === 0 ? "No active milestone payments" : "Complete active quests first",
        met: activeQuestsCount === 0,
      },
      {
        key: "verified",
        label: "Party Lead verified",
        note: leadVerified ? "You are the verified Party Lead" : "Identity verification not completed yet",
        met: leadVerified,
      },
      {
        key: "notified",
        label: "All members notified",
        note: `${members.length} member${members.length === 1 ? "" : "s"} will be notified`,
        met: false,
      },
    ],
    [activeQuestsCount, leadVerified, members.length],
  );

  const isEligible = activeQuestsCount === 0 && Boolean(party?.id && isPartyUuid(party.id));
  const isNameMatched = useMemo(
    () => Boolean(party?.name) && typed.trim() === party.name.trim(),
    [typed, party?.name],
  );
  const readyToDelete = isEligible && isNameMatched;

  const backTarget = party?.id
    ? `/party-formation/lead?partyId=${encodeURIComponent(party.id)}`
    : "/party-formation";

  const submit = async () => {
    if (!isNameMatched) {
      setConfirmError("Please type the exact party name to confirm.");
      return;
    }
    if (!isEligible) {
      dispatch(
        showSnackbar({
          message: "All deletion eligibility conditions must be met before deleting.",
          type: "warning",
        }),
      );
      return;
    }
    setConfirmError("");
    setSubmitting(true);
    try {
      await partyApi.deleteParty(party.id);
      dispatch(showSnackbar({ message: `${party.name} deleted.`, type: "success" }));
      navigate("/party-formation");
    } catch (err) {
      const apiMsg = getPartyApiError(err, "Failed to delete party.");
      const rawText = [
        apiMsg,
        err?.message,
        err?.data?.detail,
        err?.data?.message,
        err?.data?.error,
      ]
        .filter((v) => typeof v === "string")
        .join(" ")
        .toLowerCase();
      const isForeignKeyError =
        rawText.includes("23503") ||
        rawText.includes("foreign key constraint") ||
        rawText.includes("fk_parties_members");
      dispatch(
        showSnackbar({
          message: isForeignKeyError
            ? "Unable to delete party. Please try again later."
            : apiMsg,
          type: "error",
        }),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout searchPlaceholder={APP_STRINGS.PARTY.PAGE.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="px-page">
            <div className="tg-s-1kti60">
              <Loader size={68} />
            </div>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  if (!party) {
    return (
      <DashboardLayout searchPlaceholder={APP_STRINGS.PARTY.PAGE.SEARCH_PLACEHOLDER}>
        <ScrollArea>
          <div className="px-page">
            <Cards variant="base" className="px-card" radius="md" bg="#ffffff" border="1px solid #e7edf6" padding="28px">
              <h2 className="px-head__title">No party found</h2>
              <p className="px-head__sub">Only an existing party can be deleted.</p>
              <div style={{ marginTop: "16px" }}>
                <SecondaryButton text="Back to Party Formation" onClick={() => navigate("/party-formation")} />
              </div>
            </Cards>
          </div>
        </ScrollArea>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout searchPlaceholder={APP_STRINGS.PARTY.PAGE.SEARCH_PLACEHOLDER}>
      <ScrollArea>
        <div className="px-page">
          <header className="px-head">
            <div>
              <h1 className="px-head__title">
                {D.TITLE}
                <span className="px-chip px-chip--danger">
                  <Icon name="TriangleAlert" size={ICON_SIZES.XS} color={COLORS.red} stroke={COLORS.red} />
                  {D.BADGE}
                </span>
              </h1>
              <p className="px-head__sub">{D.SUBTITLE.replace("{role}", D.ROLE)}</p>
            </div>
            <SecondaryButton
              className="px-btn"
              text={D.BACK}
              icon={<Icon name="ArrowLeft" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
              iconPosition="left"
              onClick={() => navigate(backTarget)}
            />
          </header>

          <PartyIdentityCard party={party} showLeadBadge leadLabel={D.ROLE} />

          <EligibilityGrid eligibility={eligibility} />
          <DeletionExplainer />
          <ConsentPanel members={members} />

          {/* ---------------- Confirm ---------------- */}
          <Cards
            variant="base"
            className="px-card px-card--confirm"
            radius="md"
            bg="rgba(255,255,255,0.6)"
            border="1px solid #fecaca"
            padding="24px 28px"
          >
            <h3 className="px-card__title">
              <Icon name="Trash" size={ICON_SIZES.MD} color={COLORS.red} stroke={COLORS.red} />
              {D.CONFIRM.TITLE}
            </h3>
            <p className="px-section__hint">
              {D.CONFIRM.HINT.split("{name}")[0]}
              <code className="px-confirm__code">{party.name}</code>
              {D.CONFIRM.HINT.split("{name}")[1]}
            </p>
            <input
              type="text"
              className={`px-confirm ${confirmError ? "is-error" : ""}`}
              aria-invalid={Boolean(confirmError)}
              placeholder={D.CONFIRM.PLACEHOLDER}
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                if (confirmError) setConfirmError("");
              }}
            />
            {confirmError && <p className="px-confirm__error">{confirmError}</p>}
          </Cards>

          <ActionFooter
            note={readyToDelete ? "Ready to delete. This action cannot be undone." : D.FOOTER_NOTE}
            noteTone={readyToDelete ? "danger" : "muted"}
            noteIcon={readyToDelete ? null : "Lock"}
            cancelText={D.CANCEL}
            cancelClassName="px-btn--cancel"
            actionText={D.ACTION}
            actionClassName={readyToDelete ? "px-btn--danger" : "px-btn--danger-muted"}
            actionIcon={<Icon name="Trash" size={ICON_SIZES.XS} color={COLORS.white} stroke={COLORS.white} />}
            loading={submitting}
            onCancel={() => navigate(backTarget)}
            onAction={submit}
          />
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
