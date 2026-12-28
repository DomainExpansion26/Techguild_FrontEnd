// [TechGuild Update: 14-10-2026] Leave Party — member + lead confirmation screens aligned to /v1/parties/* APIs.
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { DashboardLayout, Cards, PrimaryButton, SecondaryButton, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { ScrollArea } from "@/flows/shared/party/PartyUi";
import {
  extractSelfIdentity,
  getInitials,
  normalizePartyRecord,
  resolvePartyMembers,
} from "@/flows/individual/pages/JoinParty/partyData";
import { showSnackbar } from "@/store";
import { partyApi, getPartyApiError, isPartyUuid } from "@/services/api/modules/partyApi";
import { profileApi } from "@/services/api/modules/profileApi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import {
  MEMBER_WARNINGS,
  LEAD_WARNINGS,
  REASONS,
} from "./partyExitData";
import "./partypexit.css";
import { COLORS } from "@/constants";

const X = APP_STRINGS.PARTY_EXIT;
const CANDIDATE_COLORS = ["#7c3aed", "#0284c7", "#ea580c", "#16a34a"];

/**
 * Party identity strip (logo, name, badges, member/quest/created counts).
 * Shared with PartyDelete.
 */
export function PartyIdentityCard({ party, showLeadBadge = false, leadLabel }) {
  return (
    <Cards
      variant="base"
      className="px-party"
      radius="md"
      bg="rgba(255,255,255,0.6)"
      border="1px solid #e7edf6"
      padding="24px 28px"
    >
      <div className="px-party__row">
        <span className="px-party__logo" style={{ backgroundColor: party.color || COLORS.brandBlue }}>
          {party.initials}
        </span>

        <div className="px-party__body">
          <div className="px-party__nameline">
            <h2 className="px-party__name">{party.name}</h2>
            {party.verified && <Icon name="Verified" size={ICON_SIZES.SM} color={COLORS.blue} stroke={COLORS.blue} />}
            {showLeadBadge && (
              <span className="px-chip px-chip--lead">
                <Icon name="Crown" size={ICON_SIZES["2XS"]} color={COLORS.amberDark} stroke={COLORS.amberDark} />
                {leadLabel}
              </span>
            )}
          </div>

          <span className="px-chip px-chip--active">
            <span className="px-dot" />
            {party.active ? "Active Party" : "Inactive Party"}
          </span>

          <ul className="px-party__meta">
            <li>
              <Icon name="Users" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
              {party.members ?? 0} Members
            </li>
            <li>
              <Icon name="Briefcase" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
              {party.activeQuests ?? 0} Active Quests
            </li>
            {party.created && (
              <li>
                <Icon name="Calendar" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
                Created on {party.created}
              </li>
            )}
          </ul>
        </div>
      </div>
    </Cards>
  );
}

/**
 * Optional exit-reason picker.
 */
export function ReasonPicker({ value, onChange, title, hint }) {
  return (
    <section className="px-section">
      <h3 className="px-section__title">
        {title}
        <span className="px-optional">{X.MEMBER.OPTIONAL}</span>
      </h3>
      <p className="px-section__hint">{hint}</p>

      <div className="px-reasons" role="radiogroup" aria-label={title}>
        {REASONS.map((r) => {
          const on = value === r.key;
          return (
            <button
              key={r.key}
              type="button"
              role="radio"
              aria-checked={on}
              className={`px-reason ${on ? "is-on" : ""} ${r.key === "other" ? "px-reason--wide" : ""}`}
              onClick={() => onChange(on ? null : r.key)}
            >
              <span className={`px-radio ${on ? "is-on" : ""}`} />
              <span className="px-reason__icon">
                <Icon name={r.icon} size={ICON_SIZES.SM} color={COLORS.slate500} stroke={COLORS.slate500} />
              </span>
              <span className="px-reason__body">
                <span className="px-reason__label">{r.label}</span>
                <span className="px-reason__desc">{r.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Sticky footer bar: a lock note on the left, Cancel + the primary action on the right.
 */
export function ActionFooter({
  note,
  noteTone = "muted",
  noteIcon = "Lock",
  cancelText,
  cancelClassName = "",
  actionText,
  actionClassName = "px-btn--danger",
  actionIcon = null,
  disabled,
  loading = false,
  onCancel,
  onAction,
}) {
  return (
    <div className="px-footer">
      <p className={`px-footer__note px-footer__note--${noteTone}`}>
        {noteIcon && (
          <Icon
            name={noteIcon}
            size={ICON_SIZES.XS}
            color={noteTone === "danger" ? COLORS.red : COLORS.slate400}
            stroke={noteTone === "danger" ? COLORS.red : COLORS.slate400}
          />
        )}
        {note}
      </p>

      <div className="px-footer__actions">
        <SecondaryButton
          className={`px-btn ${cancelClassName}`.trim()}
          text={cancelText}
          onClick={onCancel}
        />
        <PrimaryButton
          className={`px-btn ${actionClassName}`.trim()}
          text={actionText}
          icon={actionIcon}
          iconPosition="left"
          disabled={disabled}
          loading={loading}
          onClick={onAction}
        />
      </div>
    </div>
  );
}

/** Amber consequence banner with a bullet list. */
function WarnBanner({ title, items }) {
  return (
    <div className="px-warn">
      <Icon name="TriangleAlert" size={ICON_SIZES.MD} color={COLORS.amberDark} stroke={COLORS.amberDark} />
      <div>
        <p className="px-warn__title">{title}</p>
        <ul className="px-warn__list">
          {items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function PartyExit({ onDone }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const queryPartyId = searchParams.get("partyId") || "";
  const isLead = pathname.endsWith("/leave-lead");

  const cfg = isLead ? X.LEAD : X.MEMBER;
  const warnings = isLead ? LEAD_WARNINGS : MEMBER_WARNINGS;

  const [loading, setLoading] = useState(true);
  const [party, setParty] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [reason, setReason] = useState(isLead ? null : REASONS[0].key);
  const [feedback, setFeedback] = useState("");
  const [successor, setSuccessor] = useState(null);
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
          setCandidates([]);
          setLoading(false);
          return;
        }

        const [detailRes, membersRes, questsRes, profileRes] = await Promise.allSettled([
          partyApi.getPartyById(targetId),
          partyApi.getPartyMembers(targetId),
          partyApi.getActiveQuests(),
          profileApi.getProfile(),
        ]);
        if (!active) return;

        const selfIdentity = extractSelfIdentity({
          user,
          token,
          profileResponse: profileRes.status === "fulfilled" ? profileRes.value : null,
        });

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
        const activeQuestsCount = Array.isArray(qList) ? qList.length : normalized.activeQuests || 0;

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
          activeQuests: activeQuestsCount,
          created: normalized.createdDate || normalized.since,
        });

        const resolvedMembers = await resolvePartyMembers({
          rawMembers,
          selfIdentity,
          fetchPublicProfile: (slug) => profileApi.getPublicProfile(slug),
        });
        if (!active) return;

        setCandidates(
          resolvedMembers
            .filter((m) => !m.isYou && !m.isLead)
            .map((m, idx) => ({
              id: m.user_id || m.id || m.name,
              name: m.name,
              initials: getInitials(m.name, "PM"),
              color: CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length],
              avatarUrl: m.avatarUrl || "",
              role: m.position || m.role,
              questsCount: m.questsCount ?? null,
              joined: m.joined_at
                ? new Date(m.joined_at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "",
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

  const backTarget = party?.id
    ? isLead
      ? `/party-formation/lead?partyId=${encodeURIComponent(party.id)}`
      : `/party-formation/member?partyId=${encodeURIComponent(party.id)}`
    : "/party-formation";

  const blocked = isLead
    ? !successor || !party?.id || !isPartyUuid(party.id)
    : !party?.id || !isPartyUuid(party.id);

  const submit = async () => {
    if (isLead) {
      dispatch(
        showSnackbar({
          message: "Leadership transfer is not available yet — backend API is not integrated.",
          type: "warning",
        }),
      );
      return;
    }

    if (!party?.id || !isPartyUuid(party.id)) {
      dispatch(showSnackbar({ message: "Valid party ID is required to leave.", type: "error" }));
      return;
    }

    const reasonText = [reason, feedback].filter(Boolean).join(" — ") || "Leaving party";
    setSubmitting(true);
    try {
      await partyApi.leaveParty(party.id, reasonText);
      dispatch(showSnackbar({ message: X.MESSAGES.LEFT.replace("{party}", party.name), type: "success" }));
      if (onDone) onDone();
      else navigate("/party-formation");
    } catch (err) {
      dispatch(showSnackbar({ message: getPartyApiError(err, "Failed to leave party."), type: "error" }));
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
              <p className="px-head__sub">You do not belong to an active party.</p>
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
          {/* ---------------- Header ---------------- */}
          <header className="px-head">
            <div>
              <h1 className="px-head__title">{X.MEMBER.TITLE}</h1>
              <p className="px-head__sub">
                {isLead ? (
                  <>
                    {X.LEAD.SUBTITLE.split("{role}")[0]}
                    <span className="px-head__role">{X.LEAD.ROLE}</span>
                    {X.LEAD.SUBTITLE.split("{role}")[1]}
                  </>
                ) : (
                  X.MEMBER.SUBTITLE
                )}
              </p>
            </div>
            <SecondaryButton
              className="px-btn px-btn--cancel"
              text={X.BACK}
              icon={<Icon name="ArrowLeft" size={ICON_SIZES.XS} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
              iconPosition="left"
              onClick={() => navigate(backTarget)}
            />
          </header>

          <PartyIdentityCard party={party} showLeadBadge={isLead} leadLabel={X.LEAD.ROLE} />

          <WarnBanner
            title={isLead ? X.LEAD.WARN_TITLE.replace("{role}", X.LEAD.ROLE) : X.MEMBER.WARN_TITLE}
            items={warnings}
          />

          {/* ---------------- Leadership transfer (lead only) ---------------- */}
          {isLead && (
            <section className="px-section">
              <h3 className="px-section__title">
                <Icon name="Crown" size={ICON_SIZES.MD} color={COLORS.amberDark} stroke={COLORS.amberDark} />
                {X.LEAD.TRANSFER_TITLE}
                <span className="px-chip px-chip--required">{X.LEAD.REQUIRED}</span>
              </h3>
              <p className="px-section__hint">{X.LEAD.TRANSFER_HINT}</p>

              {candidates.length === 0 ? (
                <p className="px-section__hint" style={{ marginTop: "10px" }}>
                  No other members available to transfer leadership to.
                </p>
              ) : (
                <div className="px-successors" role="radiogroup" aria-label={X.LEAD.TRANSFER_TITLE}>
                  {candidates.map((c) => {
                    const on = successor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        className={`px-successor ${on ? "is-on" : ""}`}
                        onClick={() => setSuccessor(c.id)}
                      >
                        <span
                          className="px-avatar"
                          style={{ backgroundColor: c.avatarUrl ? "transparent" : c.color }}
                        >
                          {c.avatarUrl ? (
                            <img src={c.avatarUrl} alt={c.name} className="tg-s-b6ey1h" />
                          ) : (
                            c.initials
                          )}
                        </span>
                        <span className="px-successor__body">
                          <span className="px-successor__name">{c.name}</span>
                          <span className="px-successor__role">{c.role}</span>
                          {(c.questsCount !== null || c.joined) && (
                            <span className="px-successor__meta">
                              {c.questsCount !== null && (
                                <span className="px-successor__meta-item">
                                  <Icon name="Briefcase" size={ICON_SIZES["2XS"]} color={COLORS.slate400} stroke={COLORS.slate400} />
                                  {X.QUEST.replace("{n}", String(c.questsCount))}
                                </span>
                              )}
                              {c.joined && (
                                <span className="px-successor__meta-item">
                                  <Icon name="Calendar" size={ICON_SIZES["2XS"]} color={COLORS.slate400} stroke={COLORS.slate400} />
                                  {X.JOINED.replace("{date}", c.joined)}
                                </span>
                              )}
                            </span>
                          )}
                        </span>
                        <span className={`px-radio px-radio--end ${on ? "is-on" : ""}`} />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <ReasonPicker
            value={reason}
            onChange={setReason}
            title={X.MEMBER.REASON_TITLE}
            hint={X.MEMBER.REASON_HINT}
          />

          {/* ---------------- Feedback ---------------- */}
          <section className="px-section">
            <h3 className="px-section__title">
              {X.MEMBER.FEEDBACK_LABEL}
              <span className="px-optional">{X.MEMBER.OPTIONAL}</span>
            </h3>
            <div className="px-textarea">
              <textarea
                className="px-textarea__field"
                placeholder={X.MEMBER.FEEDBACK_PLACEHOLDER}
                value={feedback}
                maxLength={300}
                onChange={(e) => setFeedback(e.target.value)}
              />
              <span className="px-textarea__count">
                {feedback.length} / 300
              </span>
            </div>
          </section>

          <ActionFooter
            note={
              isLead
                ? X.LEAD.FOOTER_NOTE
                : X.MEMBER.FOOTER_NOTE
            }
            noteTone="muted"
            cancelText={X.CANCEL}
            cancelClassName="px-btn--cancel"
            actionText={cfg.ACTION}
            actionClassName={isLead && blocked ? "px-btn--danger-muted" : "px-btn--danger"}
            actionIcon={
              <Icon
                name="LogOut"
                size={ICON_SIZES.XS}
                color={COLORS.white}
                stroke={COLORS.white}
              />
            }
            disabled={blocked}
            loading={submitting}
            onCancel={() => navigate(backTarget)}
            onAction={submit}
          />
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
