// [TechGuild Update: 13-10-2026] Create Party wizard — right-rail "Party Summary" card
import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Cards } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { MemberAvatar } from "@/flows/shared/party/PartyUi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { showSnackbar } from "@/store";
import "./partysummary.css";
import { COLORS } from "@/constants";

const { REVIEW, LIMITS } = APP_STRINGS.CREATE_PARTY;

const AVATAR_COLORS = ["#103ca4", "#e7000b", "#9810fa", "#f54900", "#00a63e", "#103ca4"];

/**
 * Right rail for every step. The card is intentionally step-aware: it mirrors
 * the Figma frames, where each step shows a different level of detail
 * (step 1 shows empty placeholders, later steps show real values + a checklist).
 */
function useLogoUrl(logo) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!logo) {
      setUrl(null);
      return;
    }
    if (typeof logo === "string") {
      setUrl(logo);
      return;
    }
    const objectUrl = URL.createObjectURL(logo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logo]);
  return url;
}

export default function PartySummary({ step, draft, leadName = "You", submissionId }) {
  const dispatch = useDispatch();
  const logoUrl = useLogoUrl(draft.logo);
  const [descExpanded, setDescExpanded] = useState(false);
  const total = LIMITS.MEMBERS_MIN;
  const memberCount = 1 + draft.invited.length;
  const metMinimum = memberCount >= total;
  const uniqueSkillsCount = Array.from(
    new Set(
      (draft.positions || [])
        .flatMap((p) => (Array.isArray(p.skills) ? p.skills : []))
        .map((s) => String(s).trim())
        .filter(Boolean),
    ),
  ).length;

  const formattedTag = draft.tag?.trim() ? `@${draft.tag.trim().replace(/^@/, "")}` : "";

  const handleCopyTag = async () => {
    if (!formattedTag) return;
    try {
      await navigator.clipboard.writeText(formattedTag);
      dispatch(showSnackbar({ message: "Party tag copied to clipboard.", type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: "Failed to copy party tag.", type: "error" }));
    }
  };

  const categoryLabels = APP_STRINGS.CREATE_PARTY.CATEGORIES.filter((c) =>
    draft.categories.includes(c.id),
  ).map((c) => c.label);
  const categoryText = categoryLabels.length ? categoryLabels.join(", ") : null;

  /* ---------------- Step 1: nothing entered yet ---------------- */
  if (step === 1) {
    return (
      <Cards
        variant="base"
        className="cp-summary"
        radius="md"
        bg="rgba(255,255,255,0.6)"
        border="1px solid #e7edf8"
        padding="24px"
      >
        <h3 className="cp-summary__title">Party Summary</h3>
        <p className="cp-summary__sub">Your party overview (will update as you progress).</p>

        <div className="cp-summary__identity">
          <span className="cp-summary__avatar tg-s-58v48t">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Party logo"
                className="tg-s-b6ey1h"
              />
            ) : (
              <Icon name="Users" size={ICON_SIZES.LG} color={COLORS.gray400} stroke={COLORS.gray400} />
            )}
          </span>
          <div>
            <div className="cp-summary__name">{draft.name?.trim() || "Party Name"}</div>
            {!draft.name?.trim() && (
              <div className="cp-summary__value">{REVIEW.NOT_SET}</div>
            )}
            <div className="cp-summary__muted">
              {formattedTag || "@username"}
              {formattedTag && (
                <button
                  type="button"
                  onClick={handleCopyTag}
                  aria-label="Copy party tag"
                  className="tg-s-1lcqrq"
                >
                  <Icon name="Files" size={ICON_SIZES["2XS"]} color={COLORS.gray400} stroke={COLORS.gray400} />
                </button>
              )}
            </div>
          </div>
        </div>

        <dl className="cp-summary__rows">
          <Row label={REVIEW.LABEL_DESCRIPTION} value={draft.description ? draft.description : REVIEW.NOT_SET} />
          <Row label={REVIEW.LABEL_CATEGORY} value={categoryText || REVIEW.NOT_SELECTED} />
          <Row label={REVIEW.LABEL_POSITIONS} value={draft.positions.length ? `${draft.positions.length} positions` : REVIEW.NOT_SELECTED} />
          <Row
            label={REVIEW.SEC_MEMBERS}
            value={
              <>
                1 (Only you)&nbsp;
                <span className="cp-summary__badge cp-summary__badge--warn">
                  Min. {LIMITS.MEMBERS_MIN} required
                </span>
              </>
            }
          />
          <Row
            label={REVIEW.LABEL_LEAD}
            value={
              <span className="cp-summary__lead">
                <MemberAvatar name="You" size={22} color={COLORS.brandBlue} />
                You
              </span>
            }
          />
          <Row label="Status" value={<span className="cp-summary__dot">Draft</span>} />
        </dl>

        <div className="cp-summary__note">
          <Icon name="Shield" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          <span>
            To create a party, you need at least {LIMITS.MEMBERS_MIN} members including you.
          </span>
        </div>
      </Cards>
    );
  }

  /* ---------------- Step 5: post-submit ---------------- */
  if (step === 5) {
    return (
      <>
        <Cards
          variant="base"
          className="cp-summary"
          radius="md"
          bg="rgba(255,255,255,0.6)"
          border="1px solid #e7edf8"
          padding="24px"
        >
          <h3 className="cp-summary__title">Party Summary</h3>

          <div className="cp-summary__identity cp-summary__identity--compact">
            <span className="cp-summary__logo tg-s-58v48t">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Party logo"
                  className="tg-s-b6ey1h"
                />
              ) : (
                <Icon name="Shield" size={ICON_SIZES.LG} color={COLORS.white} stroke={COLORS.white} />
              )}
            </span>
            <div>
              <div className="cp-summary__name">{draft.name?.trim() || "Untitled Party"}</div>
              <div className="cp-summary__meta">
                <span className="cp-summary__pill">Draft</span>
                <span className="cp-summary__muted-inline">
                  <Icon name="FolderOpen" size={ICON_SIZES["2XS"]} color={COLORS.gray400} stroke={COLORS.gray400} />
                  {categoryText || "—"}
                </span>
              </div>
            </div>
          </div>

          <dl className="cp-summary__rows cp-summary__rows--labels">
            <Row label="DESCRIPTION" value={draft.description || REVIEW.NOT_SET} />
            <Row
              label="MEMBERS"
              value={
                <span className="cp-summary__members">
                  <AvatarStack names={["You", ...draft.invited.map((m) => m.name)]} />
                  <strong>
                    {memberCount} / {total}
                  </strong>
                </span>
              }
            />
            <Row label="PARTY LEAD" value={leadName} />
            {/* Figma "party created success" 225:28 renames this row POSITIONS
                and shows the bare count (skills are per-position now). */}
            <Row label="POSITIONS" value={draft.positions.length} />
            <Row label={REVIEW.LABEL_VISIBILITY.toUpperCase()} value={REVIEW.VALUE_PUBLIC} />
            <Row
              label="SUBMITTED ON"
              value={submissionId?.submittedOn || "—"}
            />
          </dl>
        </Cards>
      </>
    );
  }

  /* ---------------- Steps 2-4: live values + progress checklist ---------------- */
  const checklist = [
    {
      label: "Party details added",
      done: Boolean(
        draft.name?.trim() &&
          draft.tag?.trim() &&
          draft.description?.trim() &&
          draft.categories?.length > 0,
      ),
    },
    {
      label: `${LIMITS.MEMBERS_MIN} members added`,
      done: metMinimum,
      current: !metMinimum,
    },
    {
      label: "Positions added",
      done: draft.positions.length > 0,
      current: metMinimum && draft.positions.length === 0,
    },
    { label: "Review and submit", done: step === 4, current: step === 4 },
  ];

  const incomplete = checklist.findIndex((c) => !c.done);

  return (
    <Cards
      variant="base"
      className="cp-summary"
      radius="md"
      bg="rgba(255,255,255,0.6)"
      border="1px solid #e7edf8"
      padding="24px"
    >
      <h3 className="cp-summary__title">Party Summary</h3>
      <p className="cp-summary__sub">
        {step === 4 ? "Quick overview of your party" : "This will update as you progress."}
      </p>

      <div className="cp-summary__identity cp-summary__identity--compact">
        <span className="cp-summary__logo tg-s-58v48t">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Party logo"
              className="tg-s-b6ey1h"
            />
          ) : (
            <Icon name="Shield" size={ICON_SIZES.LG} color={COLORS.white} stroke={COLORS.white} />
          )}
        </span>
        <div>
          <div className="cp-summary__name">{draft.name?.trim() || "Untitled Party"}</div>
          <div className="cp-summary__meta">
            <span className="cp-summary__pill">Draft</span>
            <span className="cp-summary__muted-inline">
              <Icon name="FolderOpen" size={ICON_SIZES["2XS"]} color={COLORS.gray400} stroke={COLORS.gray400} />
              {categoryText || "—"}
            </span>
          </div>
        </div>
      </div>

      {draft.description && (
        <>
          <div className="cp-summary__label">DESCRIPTION</div>
          <p className="cp-summary__desc">
            {draft.description.length > 90 && !descExpanded
              ? `${draft.description.slice(0, 90)}...`
              : draft.description}
            {draft.description.length > 90 && (
              <>
                {" "}
                <button
                  type="button"
                  className="cp-summary__link"
                  onClick={() => setDescExpanded((v) => !v)}
                >
                  {descExpanded ? "See less" : "See more"}
                </button>
              </>
            )}
          </p>
        </>
      )}

      <div className="cp-summary__label">MEMBERS</div>
      <div className="cp-summary__members">
        <AvatarStack names={["You", ...draft.invited.map((m) => m.name)]} />
        <span className={metMinimum ? "cp-summary__ok" : "cp-summary__pending"}>
          <strong>
            {memberCount} / {total} minimum
          </strong>
        </span>
      </div>
      {metMinimum && <div className="cp-summary__progress cp-summary__progress--full" />}

      <dl className="cp-summary__rows cp-summary__rows--labels">
        <Row label="PARTY LEAD" value={leadName} />
        <Row
          label="SKILLS"
          value={
            uniqueSkillsCount > 0
              ? `${uniqueSkillsCount} skill${uniqueSkillsCount === 1 ? "" : "s"} added`
              : "Not added yet"
          }
        />
        {step === 4 && <Row label="VISIBILITY" value={REVIEW.VALUE_PUBLIC} />}
        <Row label="STATUS" value={<span className="cp-summary__dot">Draft</span>} />
      </dl>

      <div className="cp-summary__checklist">
        <p className="cp-summary__checklist-title">
          {step === 4 ? "Completed Steps" : "Complete these steps to proceed"}
        </p>
        {checklist.map((c, i) => (
          <div key={c.label} className="cp-check">
            <span
              className={`cp-check__dot ${c.done ? "is-done" : c.current && i === incomplete ? "is-current" : ""}`}
            >
              {c.done && (
                <Icon name="Check" size={10} color={COLORS.white} stroke={COLORS.white} strokeWidth={3} />
              )}
              {!c.done && !c.current && <span className="cp-check__hollow" />}
            </span>
            <span className={`cp-check__label ${c.done || c.current ? "is-active" : ""}`}>{c.label}</span>
          </div>
        ))}
      </div>

      {step === 4 && metMinimum && (
        <div className="cp-summary__alert">
          <Icon name="Lock" size={ICON_SIZES.MD} color="#ea580c" stroke="#ea580c" />
          <div>
            <p className="cp-summary__alert-title">Minimum requirement met</p>
            <p className="cp-summary__alert-body">You have added {memberCount} members.</p>
            <p className="cp-summary__alert-body">Your party is ready to be submitted.</p>
          </div>
        </div>
      )}

      {step === 4 && !metMinimum && (
        <div className="cp-summary__alert cp-summary__alert--warn">
          <Icon name="TriangleAlert" size={ICON_SIZES.MD} color={COLORS.orangeBrown} stroke={COLORS.orangeBrown} />
          <div>
            <p className="cp-summary__alert-title">Minimum requirement not met</p>
            <p className="cp-summary__alert-body">
              You have {memberCount} of {total} members. Invite {total - memberCount} more to
              continue.
            </p>
          </div>
        </div>
      )}
    </Cards>
  );
}

function Row({ label, value }) {
  return (
    <div className="cp-summary__row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function AvatarStack({ names }) {
  const shown = names.slice(0, 4);
  return (
    <span className="cp-avatar-stack">
      {shown.map((n, i) => (
        <MemberAvatar
          key={`${n}-${i}`}
          name={n}
          size={26}
          ring
          color={AVATAR_COLORS[i % AVATAR_COLORS.length]}
        />
      ))}
      {names.length > shown.length && (
        <span className="cp-avatar-stack__more tg-s-1g7sx2">
          +{names.length - shown.length}
        </span>
      )}
    </span>
  );
}
