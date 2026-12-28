// [TechGuild Update: 13-10-2026] Join Party — Step 2 party detail (Figma "2", node 197:6224)
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { Cards, Popup, PrimaryButton } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { MemberAvatar, Stars } from "@/flows/shared/party/PartyUi";
import { profileApi } from "@/services/api/modules/profileApi";
import { RANK_TONES, shortLocation, getInitials } from "../partyData";
import { showSnackbar } from "@/store";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import "./partydetail.css";
import { COLORS } from "@/constants";

const { DETAIL } = APP_STRINGS.JOIN_PARTY;

export default function PartyDetail({ party, onRequest }) {
  const dispatch = useDispatch();
  const [memberProfile, setMemberProfile] = useState(null);
  const tone = party.rank ? (RANK_TONES[party.rank] || RANK_TONES.F) : null;
  const roster = Array.isArray(party.roster) ? party.roster : [];
  const skills = Array.isArray(party.skills) ? party.skills : [];
  const portfolio = Array.isArray(party.portfolio) ? party.portfolio : [];
  const reviews = Array.isArray(party.reviews) ? party.reviews : [];
  const lookingFor = Array.isArray(party.lookingFor) ? party.lookingFor : [];
  const isFull = party.memberLimit > 0 && party.members >= party.memberLimit;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      dispatch(showSnackbar({ message: "Party link copied to clipboard.", type: "success" }));
    } catch {
      dispatch(showSnackbar({ message: "Could not copy link.", type: "info" }));
    }
  };

  const handleBookmark = () => {
    dispatch(
      showSnackbar({
        message: "Bookmarking parties is not integrated in the backend yet.",
        type: "warning",
      }),
    );
  };

  const handleViewMemberProfile = async (member) => {
    const rawSlug = member?.handle ? String(member.handle).replace(/^@/, "").trim() : "";
    if (!rawSlug || rawSlug.includes("@")) {
      dispatch(
        showSnackbar({
          message: "Public profile lookup requires a profile slug — not available for this member.",
          type: "info",
        }),
      );
      return;
    }
    try {
      const res = await profileApi.getPublicProfile(rawSlug);
      setMemberProfile({ name: member.name, ...(res?.data ?? res) });
    } catch {
      dispatch(
        showSnackbar({
          message: "Public profile could not be loaded for this member.",
          type: "info",
        }),
      );
    }
  };

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <Cards
        variant="base"
        className="jd-hero"
        radius="md"
        bg="rgba(255,255,255,0.6)"
        border="1px solid #e7edf8"
        padding="28px"
      >
        <div className="jd-hero__main">
          <span className="jd-hero__avatar" style={{ backgroundColor: party.avatarColor || COLORS.brandBlue }}>
            {party.logoUrl ? (
              <img src={party.logoUrl} alt={party.name} className="tg-s-b6ey1h" />
            ) : (
              getInitials(party.name)
            )}
          </span>
          <div className="jd-hero__ident">
            <div className="jd-hero__title">
              <h1 className="jd-hero__name">{party.name}</h1>
              {party.verified && (
                <span className="jd-hero__verified" aria-label="Verified">
                  <Icon name="CircleCheck" size={ICON_SIZES["2XL"]} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
                </span>
              )}
              {tone && (
                <span className="jd-hero__rank" style={{ backgroundColor: tone.bg, color: tone.fg }}>
                  Rank {party.rank}
                </span>
              )}
              {party.active && (
                <span className="jd-hero__active">
                  <span className="jd-hero__dot" />
                  Active
                </span>
              )}
            </div>
            <p className="jd-hero__sub">
              {[party.tag, party.category, party.location].filter(Boolean).join(" · ") || "Party"}
            </p>
            <div className="jd-hero__facts">
              {party.rating !== null && party.rating !== undefined && (
                <span>
                  <Stars value={party.rating} size={ICON_SIZES.XS} />
                  <strong>{party.rating}</strong>
                  <span className="jd-hero__muted">({party.reviewCount ?? 0} reviews)</span>
                </span>
              )}
              <span>
                <Icon name="Users" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
                {party.members ?? roster.length} Members
              </span>
              <span>
                <Icon name="Files" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
                {party.projects ?? 0} Projects
              </span>
              {party.success !== null && party.success !== undefined && (
                <span>
                  <Icon name="TrendingUp" size={ICON_SIZES.XS} color={COLORS.slate400} stroke={COLORS.slate400} />
                  {party.success}% Success
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="jd-hero__actions">
          <button
            type="button"
            className="jd-iconbtn"
            aria-label="Bookmark party"
            onClick={handleBookmark}
          >
            <Icon name="Bookmark" size={ICON_SIZES.LG} color={COLORS.slate700} stroke={COLORS.slate700} />
          </button>
          <button
            type="button"
            className="jd-iconbtn"
            aria-label="Share party link"
            onClick={handleShare}
          >
            <Icon name="ExternalLink" size={ICON_SIZES.LG} color={COLORS.slate700} stroke={COLORS.slate700} />
          </button>
          <PrimaryButton className="jd-hero__cta" text={DETAIL.REQUEST_TITLE} onClick={onRequest} />
        </div>

        <div className="jd-stats">
          <Stat icon="Shield" value={party.trustPoints ?? "—"} label="Trust Points" />
          <Stat icon="Briefcase" value={party.projects ?? 0} label="Projects Completed" />
          <Stat
            icon="Star"
            value={party.rating !== null && party.rating !== undefined ? `${party.rating}★` : "—"}
            label="Avg. Rating"
          />
        </div>
      </Cards>

      {/* ---------------- About ---------------- */}
      <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
        <h2 className="jd__title">{DETAIL.ABOUT_TITLE.replace("{party}", party.name)}</h2>
        <p className="jd__p">{party.about || "No party description provided yet."}</p>
        {party.aboutMore && <p className="jd__p">{party.aboutMore}</p>}
        <div className="jd__facts">
          <Fact icon="Globe" label={DETAIL.FACTS.VISIBILITY} value={party.visibility || "Public"} />
          <Fact icon="MessageSquareMore" label={DETAIL.FACTS.COMMUNICATION} value={party.communication || "In-app Chat"} />
          <Fact icon="Calendar" label={DETAIL.FACTS.AVAILABILITY} value={party.availability || "—"} />
          <Fact icon="Clock" label={DETAIL.FACTS.MEMBER_SINCE} value={party.since || "—"} />
          <Fact icon="MapPin" label={DETAIL.FACTS.LOCATION} value={shortLocation(party.location) || "—"} />
          <Fact icon="Hash" label={DETAIL.FACTS.PARTY_TAG} value={party.tag || "—"} />
        </div>
      </Cards>

      {/* ---------------- Open positions ---------------- */}
      <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
        <div className="jd__head">
          <h2 className="jd__title">{DETAIL.LOOKING_FOR_TITLE}</h2>
          <span className="jd__meta">
            {lookingFor.length > 0 ? `${lookingFor.length} open` : party.isHiring ? "Hiring" : "Not specified"}
          </span>
        </div>
        {lookingFor.length === 0 ? (
          <p className="jd__p">No specific open positions listed by this party.</p>
        ) : (
          <div className="jd__positions">
            {lookingFor.map((roleTitle) => (
              <div key={roleTitle} className="jd__position is-open">
                <span className="jd__position-icon">
                  <Icon name="Briefcase" size={ICON_SIZES.MD} color="#103ca4" stroke="#103ca4" />
                </span>
                <div className="jd__position-body">
                  <p className="jd__position-title">{roleTitle}</p>
                </div>
                <span className="jd__tag jd__tag--open">{DETAIL.STATUS_OPEN}</span>
              </div>
            ))}
          </div>
        )}
      </Cards>

      {/* ---------------- Members ---------------- */}
      <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
        <div className="jd__head">
          <h2 className="jd__title">{DETAIL.MEMBERS_TITLE}</h2>
          <span className="jd__meta">
            {party.members ?? roster.length} / {party.memberLimit || 5}
            {isFull && (
              <>
                {" · "}
                <strong className="jd__full">{DETAIL.MEMBERS_FULL}</strong>
              </>
            )}
          </span>
        </div>
        {roster.length === 0 ? (
          <p className="jd__p">No members returned for this party.</p>
        ) : (
          <div className="jd__members">
            {roster.map((m) => (
              <div key={m.id} className="jd__member">
                <MemberAvatar name={m.name} size={40} color={m.color} />
                <div className="jd__member-who">
                  <p className="jd__member-name">
                    {m.name}
                    {m.lead && <span className="jd__leadpill">Party Lead</span>}
                  </p>
                  <p className="jd__member-sub">
                    {[m.handle, m.role].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  className="jd-iconbtn jd-iconbtn--sm"
                  aria-label={`View ${m.name} profile`}
                  onClick={() => handleViewMemberProfile(m)}
                >
                  <Icon name="ExternalLink" size={ICON_SIZES.XS} color={COLORS.slate500} stroke={COLORS.slate500} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Cards>

      {/* ---------------- Skills ---------------- */}
      <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
        <h2 className="jd__title">{DETAIL.SKILLS_TITLE}</h2>
        {skills.length === 0 ? (
          <p className="jd__p">No skills listed yet.</p>
        ) : (
          <div className="jd__skills">
            {skills.map((s) => (
              <span key={s} className="jd__skill">
                {s}
              </span>
            ))}
          </div>
        )}
      </Cards>

      {/* ---------------- Portfolio ---------------- */}
      {portfolio.length > 0 && (
        <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
          <h2 className="jd__title">Party Portfolio</h2>
          <div className="jd__positions" style={{ marginTop: "14px" }}>
            {portfolio.map((item) => (
              <div key={item.id || item.title} className="jd__position">
                <span className="jd__position-icon">
                  <Icon name="FolderOpen" size={ICON_SIZES.MD} color="#103ca4" stroke="#103ca4" />
                </span>
                <div className="jd__position-body">
                  <p className="jd__position-title">{item.title}</p>
                  {item.description && <p className="jd__position-desc">{item.description}</p>}
                </div>
                {item.project_url && (
                  <a
                    href={item.project_url}
                    target="_blank"
                    rel="noreferrer"
                    className="jd__tag jd__tag--open"
                  >
                    View
                  </a>
                )}
              </div>
            ))}
          </div>
        </Cards>
      )}

      {/* ---------------- Reviews ---------------- */}
      <Cards variant="base" className="jd" radius="md" bg="rgba(255,255,255,0.6)" border="1px solid #e7edf8" padding="26px">
        <div className="jd__head">
          <h2 className="jd__title">{DETAIL.REVIEWS_TITLE}</h2>
          {party.rating !== null && party.rating !== undefined && (
            <span className="jd__rating">
              <Stars value={party.rating} size={ICON_SIZES.SM} />
              <strong>{party.rating}</strong>
              <span className="jd__meta">· {DETAIL.REVIEWS_SUMMARY.replace("{n}", party.reviewCount ?? 0)}</span>
            </span>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="jd__p">No client reviews yet.</p>
        ) : (
          <div className="jd__reviews">
            {reviews.map((r) => (
              <div key={r.id} className="jd__review">
                <MemberAvatar name={r.name} size={36} color={r.color} />
                <div className="jd__review-body">
                  <p className="jd__review-name">{r.name}</p>
                  <p className="jd__review-when">{r.when}</p>
                  <p className="jd__review-text">{r.body}</p>
                </div>
                <Stars value={r.rating} size={ICON_SIZES.XS} />
              </div>
            ))}
          </div>
        )}
      </Cards>
      <Popup
        open={Boolean(memberProfile)}
        onClose={() => setMemberProfile(null)}
        title={memberProfile?.full_name || memberProfile?.headline || memberProfile?.name || "Public Profile"}
        footer={<PrimaryButton text="Close" onClick={() => setMemberProfile(null)} />}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px" }}>
          {memberProfile?.headline && <p style={{ margin: 0, fontWeight: 600 }}>{memberProfile.headline}</p>}
          {memberProfile?.bio && <p style={{ margin: 0, color: "#475467" }}>{memberProfile.bio}</p>}
          {Array.isArray(memberProfile?.skills) && memberProfile.skills.length > 0 && (
            <div className="jd__skills">
              {memberProfile.skills.map((s) => (
                <span key={s} className="jd__skill">{s}</span>
              ))}
            </div>
          )}
        </div>
      </Popup>
    </>
  );
}

function Stat({ icon, value, label }) {
  return (
    <div className="jd-stat">
      <span className="jd-stat__icon">
        <Icon name={icon} size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
      </span>
      <div>
        <p className="jd-stat__value">{value}</p>
        <p className="jd-stat__label">{label}</p>
      </div>
    </div>
  );
}

function Fact({ icon, label, value }) {
  return (
    <div className="jd__fact">
      <dt>
        <Icon name={icon} size={ICON_SIZES.SM} color={COLORS.slate400} stroke={COLORS.slate400} />
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}
