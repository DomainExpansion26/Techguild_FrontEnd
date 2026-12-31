// [TechGuild Update: 13-10-2026] Join Party — right rail (browse + detail + request variants)
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cards, Popup, PrimaryButton, SecondaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { MemberAvatar, Stars } from "@/flows/shared/party/PartyUi";
import { profileApi } from "@/services/api/modules/profileApi";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import { useDispatch } from "react-redux";
import { shortLocation, getInitials } from "./partyData";
import { useEligibilityData } from "./useEligibilityData";
import { showSnackbar } from "@/store";
import "./joinrail.css";
import { COLORS } from "@/constants";

const { RAIL_BROWSE, DETAIL, REQUEST } = APP_STRINGS.JOIN_PARTY;

/** Checklist row with completed count, percentage, and progress bar underneath. */
export function RequirementList({ items, doneLabel }) {
  const met = items.filter((i) => i.met).length;
  const pct = items.length > 0 ? Math.round((met / items.length) * 100) : 0;

  return (
    <>
      <ul className="jr__reqs">
        {items.map((i) => (
          <li key={i.key} className={`jr__req ${i.met ? "is-met" : "is-unmet"}`}>
            <span className="jr__req-icon">
              <Icon
                name={i.met ? "CircleCheck" : "TriangleAlert"}
                size={ICON_SIZES.MD}
                color={i.met ? "#00a63e" : "#e7000b"}
                stroke={i.met ? "#00a63e" : "#e7000b"}
              />
            </span>
            {i.label}
          </li>
        ))}
      </ul>
      <div className="jr__req-meta">
        <span>
          {met} / {items.length} {doneLabel}
        </span>
        <strong>{pct}%</strong>
      </div>
      <div className="jr__progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </>
  );
}

/* ==========================================================================
   Step 1 rail — Join Requirements / Your Skills / Tips
   ========================================================================== */
export function BrowseRail({ matchedCount = 0 }) {
  const navigate = useNavigate();
  const { reqStatus, mySkills } = useEligibilityData();

  const requirementItems = [
    { key: "email", label: "Email Verified", met: reqStatus.email },
    { key: "identity", label: "Identity Verified", met: reqStatus.identity },
    { key: "profile", label: "Profile Completed", met: reqStatus.profile },
    { key: "portfolio", label: "Portfolio Added", met: reqStatus.portfolio },
  ];

  return (
    <>
      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <h3 className="jr__title">{RAIL_BROWSE.REQUIREMENTS_TITLE}</h3>
        <RequirementList items={requirementItems} doneLabel="completed" />
        <PrimaryButton
          className="jr__cta"
          text={RAIL_BROWSE.COMPLETE_PROFILE}
          icon={<Icon name="ArrowRight" size={ICON_SIZES.SM} color={COLORS.white} stroke={COLORS.white} />}
          iconPosition="right"
          onClick={() => navigate("/profile")}
        />
      </Cards>

      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <div className="jr__head">
          <h3 className="jr__title">{RAIL_BROWSE.SKILLS_TITLE}</h3>
          <button type="button" className="jr__link" onClick={() => navigate("/profile")}>
            {RAIL_BROWSE.EDIT}
          </button>
        </div>
        {mySkills.length === 0 ? (
          <p className="jr__tips-body" style={{ marginTop: "10px" }}>No skills listed on your profile yet.</p>
        ) : (
          <div className="jr__chips" style={{ marginTop: "12px" }}>
            {mySkills.map((s) => (
              <span key={s} className="jr__chip">
                {s}
              </span>
            ))}
          </div>
        )}
        <div className="jr__matched">
          <div>
            <span className="jr__matched-label">{RAIL_BROWSE.MATCHED_WITH}</span>
            <span className="jr__matched-value">
              {matchedCount} {matchedCount === 1 ? "Party" : "Parties"}
            </span>
          </div>
          <span className="jr__matched-icon">
            <Icon name="Users" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          </span>
        </div>
      </Cards>

      <Cards variant="base" className="jr jr--tips" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <div className="jr__head">
          <span className="jr__tipicon">
            <Icon name="Lightbulb" size={ICON_SIZES.LG} color={COLORS.amber} stroke={COLORS.amber} />
          </span>
          <h3 className="jr__title">{RAIL_BROWSE.TIPS_TITLE}</h3>
        </div>
        <p className="jr__tips-body">{RAIL_BROWSE.TIPS_BODY}</p>
      </Cards>
    </>
  );
}

/* ==========================================================================
   Step 2 rail — Request to Join / Party Lead / Party Info / Guild ID
   ========================================================================== */
export function DetailRail({ party, onRequest }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { reqStatus } = useEligibilityData();
  const [leadProfile, setLeadProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const roster = Array.isArray(party.roster) ? party.roster : [];
  const lead = roster.find((m) => m.lead) || roster[0] || null;

  const requirementItems = [
    { key: "email", label: "Email Verified", met: reqStatus.email },
    { key: "identity", label: "Identity Verified", met: reqStatus.identity },
    { key: "profile", label: "Profile Completed", met: reqStatus.profile },
    { key: "portfolio", label: "Portfolio Added", met: reqStatus.portfolio },
  ];

  const handleMessageLead = () => {
    navigate("/communication");
  };

  const handleViewLeadProfile = async () => {
    const rawSlug = lead?.handle ? String(lead.handle).replace(/^@/, "").trim() : "";
    if (!rawSlug || rawSlug.includes("@")) {
      dispatch(
        showSnackbar({
          message: "Public profile lookup requires a profile slug — not available for this user.",
          type: "info",
        }),
      );
      return;
    }
    setLoadingProfile(true);
    try {
      const res = await profileApi.getPublicProfile(rawSlug);
      const data = res?.data ?? res;
      setLeadProfile(data);
    } catch {
      dispatch(
        showSnackbar({
          message: "Public profile could not be loaded for this user.",
          type: "info",
        }),
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  return (
    <>
      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <h3 className="jr__title">{DETAIL.REQUEST_TITLE}</h3>
        <p className="jr__sub">
          {DETAIL.REQUEST_BODY.replace("{party}", party.name)}
        </p>
        <div className="jr__label">{DETAIL.ELIGIBILITY.toUpperCase()}</div>
        <RequirementList items={requirementItems} doneLabel="requirements met" />
        <PrimaryButton
          className="jr__cta"
          text={DETAIL.REQUEST_TITLE}
          onClick={onRequest}
        />
        <p className="jr__note">{DETAIL.NOTIFIED}</p>
      </Cards>

      {lead && (
        <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
          <h3 className="jr__title">{DETAIL.LEAD_TITLE}</h3>
          <div className="jr__lead">
            <MemberAvatar name={lead.name} size={44} color={lead.color} />
            <div>
              <p className="jr__lead-name">{lead.name}</p>
              <p className="jr__lead-role">{lead.role}</p>
              {lead.handle && <p className="jr__lead-handle">{lead.handle}</p>}
            </div>
          </div>
          <div className="jr__lead-actions">
            <SecondaryButton
              className="jr__half"
              text={DETAIL.MESSAGE}
              icon={<Icon name="MessageSquareMore" size={ICON_SIZES.XS} color={COLORS.slate700} stroke={COLORS.slate700} />}
              iconPosition="left"
              onClick={handleMessageLead}
            />
            <SecondaryButton
              className="jr__half"
              text={DETAIL.VIEW_PROFILE}
              loading={loadingProfile}
              icon={<Icon name="ExternalLink" size={ICON_SIZES.XS} color={COLORS.slate700} stroke={COLORS.slate700} />}
              iconPosition="left"
              onClick={handleViewLeadProfile}
            />
          </div>
        </Cards>
      )}

      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <h3 className="jr__title">{DETAIL.INFO_TITLE}</h3>
        <dl className="jr__facts">
          <Fact icon="Globe" label={DETAIL.FACTS.VISIBILITY} value={party.visibility || "Public"} />
          <Fact icon="MessageSquareMore" label={DETAIL.FACTS.COMMUNICATION} value={party.communication || "In-app Chat"} />
          <Fact icon="Calendar" label={DETAIL.FACTS.AVAILABILITY} value={party.availability || "—"} />
          <Fact icon="MapPin" label={DETAIL.FACTS.LOCATION} value={shortLocation(party.location) || "—"} />
          <Fact icon="Clock" label={DETAIL.FACTS.MEMBER_SINCE} value={party.since || "—"} />
        </dl>
      </Cards>

      {party.guildId && <CopyIdCard id={party.guildId} label={DETAIL.GUILD_ID_LABEL} />}

      <Popup
        open={Boolean(leadProfile)}
        onClose={() => setLeadProfile(null)}
        title={leadProfile?.full_name || leadProfile?.headline || lead?.name || "Public Profile"}
        footer={<PrimaryButton text="Close" onClick={() => setLeadProfile(null)} />}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
          {leadProfile?.headline && <p style={{ margin: 0, fontWeight: 600 }}>{leadProfile.headline}</p>}
          {leadProfile?.bio && <p style={{ margin: 0, color: "#475467" }}>{leadProfile.bio}</p>}
          {Array.isArray(leadProfile?.skills) && leadProfile.skills.length > 0 && (
            <div className="jr__chips">
              {leadProfile.skills.map((s) => (
                <span key={s} className="jr__chip">{s}</span>
              ))}
            </div>
          )}
        </div>
      </Popup>
    </>
  );
}

function Fact({ icon, label, value }) {
  return (
    <div className="jr__fact">
      <dt>
        <Icon name={icon} size={ICON_SIZES.SM} color={COLORS.slate400} stroke={COLORS.slate400} />
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

export function CopyIdCard({ id, label }) {
  const dispatch = useDispatch();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      dispatch(showSnackbar({ message: "Copied", type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: id, type: "info" }));
    }
  };
  return (
    <Cards variant="base" className="jr jr--id" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="18px 22px">
      <div className="jr__id">
        <div>
          <span className="jr__id-label">{label}</span>
          <span className="jr__id-value">{id}</span>
        </div>
        <button type="button" className="jr__id-copy" onClick={copy} aria-label={`Copy ${label}`}>
          <Icon name="Files" size={ICON_SIZES.MD} color={COLORS.slate500} stroke={COLORS.slate500} />
        </button>
      </div>
    </Cards>
  );
}

/* ==========================================================================
   Step 3 rail — Applying To / Skills Match / Eligibility Check / Tips
   ========================================================================== */
export function RequestRail({ party }) {
  const { reqStatus, mySkills } = useEligibilityData();
  const roster = Array.isArray(party.roster) ? party.roster : [];
  const skills = useMemo(() => (Array.isArray(party.skills) ? party.skills : []), [party.skills]);

  const { have, missing, matchPct } = useMemo(() => {
    const mine = new Set(mySkills.map((s) => String(s).toLowerCase()));
    const matched = skills.filter((s) => mine.has(String(s).toLowerCase()));
    const needed = skills.filter((s) => !mine.has(String(s).toLowerCase()));
    const pct = skills.length > 0 ? Math.round((matched.length / skills.length) * 100) : 0;
    return { have: matched, missing: needed, matchPct: pct };
  }, [mySkills, skills]);

  const eligibilityItems = [
    { key: "email", label: "Email Verified", met: reqStatus.email },
    { key: "identity", label: "Identity Verified", met: reqStatus.identity },
    { key: "profile", label: "Profile Completed", met: reqStatus.profile },
    { key: "portfolio", label: "Portfolio Added", met: reqStatus.portfolio },
  ];

  return (
    <>
      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <div className="jr__label">{REQUEST.APPLYING_TO.toUpperCase()}</div>
        <div className="jr__ident">
          <span className="jr__logo" style={{ backgroundColor: party.avatarColor || COLORS.brandBlue }}>
            {getInitials(party.name)}
          </span>
          <div>
            <div className="jr__ident-name">
              {party.name}
              {party.verified && <Icon name="CircleCheck" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
            </div>
            {party.rating !== null && party.rating !== undefined && (
              <div className="jr__rating">
                <Stars value={party.rating} size={ICON_SIZES.XS} />
                <span className="jr__rating-value">
                  {party.rating} · {party.reviewCount ?? 0} reviews
                </span>
              </div>
            )}
          </div>
        </div>
        <dl className="jr__facts jr__facts--tight">
          <Fact icon="Users" label="Members" value={`${party.members ?? roster.length} / ${party.memberLimit || 5}`} />
          <Fact icon="Files" label="Projects" value={`${party.projects ?? 0} completed`} />
          {party.success !== null && party.success !== undefined && (
            <Fact icon="TrendingUp" label="Success" value={`${party.success}%`} />
          )}
          {party.rank && <Fact icon="Star" label="Rank" value={`Rank ${party.rank}`} />}
        </dl>
        {roster.length > 0 && (
          <>
            <div className="jr__label">{PARTY_MEMBERS_LABEL.toUpperCase()}</div>
            <div className="jr__stack">
              {roster.slice(0, 5).map((m) => (
                <MemberAvatar key={m.id} name={m.name} size={26} ring color={m.color} />
              ))}
              {party.members > 5 && <span className="cp-avatar-stack__more jr__more">+{party.members - 5}</span>}
            </div>
          </>
        )}
      </Cards>

      {skills.length > 0 && (
        <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
          <div className="jr__head">
            <h3 className="jr__title">{REQUEST.MATCH_TITLE}</h3>
            <span className="jr__pill jr__pill--green">{matchPct}%</span>
          </div>
          <div className="jr__progress" style={{ marginTop: "10px" }}>
            <span style={{ width: `${matchPct}%`, backgroundColor: "#00a63e" }} />
          </div>

          {have.length > 0 && (
            <>
              <div className="jr__label jr__label--green">
                <Icon name="Check" size={ICON_SIZES.XS} color={COLORS.greenBright} stroke={COLORS.greenBright} strokeWidth={2.5} />
                {REQUEST.SKILLS_YOU_HAVE.toUpperCase()}
              </div>
              <div className="jr__chips">
                {have.map((s) => (
                  <span key={s} className="jr__chip jr__chip--have">{s}</span>
                ))}
              </div>
            </>
          )}

          {missing.length > 0 && (
            <>
              <div className="jr__label">{REQUEST.SKILLS_PARTY_NEEDS.toUpperCase()}</div>
              <div className="jr__chips">
                {missing.map((s) => (
                  <span key={s} className="jr__chip">{s}</span>
                ))}
              </div>
            </>
          )}
        </Cards>
      )}

      <Cards variant="base" className="jr" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="22px">
        <h3 className="jr__title">{REQUEST.ELIGIBILITY_TITLE}</h3>
        <ul className="jr__reqs">
          {eligibilityItems.map((i) => (
            <li key={i.key} className={`jr__req ${i.met ? "is-met" : "is-unmet"}`}>
              <span className="jr__req-icon">
                <Icon
                  name={i.met ? "CircleCheck" : "TriangleAlert"}
                  size={ICON_SIZES.MD}
                  color={i.met ? "#00a63e" : "#e7000b"}
                  stroke={i.met ? "#00a63e" : "#e7000b"}
                />
              </span>
              {i.label}
            </li>
          ))}
        </ul>
        {!reqStatus.portfolio && (
          <div className="jr__warn">
            <p className="jr__warn-title">
              <Icon name="TriangleAlert" size={ICON_SIZES.XS} color={COLORS.orangeBrown} stroke={COLORS.orangeBrown} />
              {REQUEST.PORTFOLIO_MISSING_TITLE}
            </p>
            <p className="jr__warn-body">{REQUEST.PORTFOLIO_MISSING_BODY}</p>
          </div>
        )}
      </Cards>

      <Cards variant="base" className="jr jr--tips" radius="md" bg="#eef4ff" border="1px solid #c7d7fe" padding="22px">
        <h3 className="jr__title jr__title--blue">
          <Icon name="Lightbulb" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
          {REQUEST.TIPS_TITLE}
        </h3>
        <ul className="jr__bullets">
          {REQUEST.TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Cards>
    </>
  );
}

const PARTY_MEMBERS_LABEL = "Current Members";

