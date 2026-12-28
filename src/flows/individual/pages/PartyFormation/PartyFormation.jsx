/* [TechGuild Update: 13-10-2026] Individual Party Formation landing page — checks existing parties via GET /v1/parties/my */
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout, Cards, PrimaryButton, SecondaryButton, Loader } from "@/Components";
import Icon from "@/Components/icons/Icon";
import { useAuth } from "@/context/AuthContext";
import { partyApi, isPartyUuid } from "@/services/api/modules/partyApi";
import { getJwtUserId, normalizePartyRecord } from "@/flows/individual/pages/JoinParty/partyData";
import { APP_STRINGS } from "@/constants/string";
import { ICON_SIZES } from "@/constants/sizes";
import partyHero from "@/assets/party-hero.jpg";
import { ScrollArea } from "@/flows/shared/party/PartyUi";
import "./PartyFormation.css";
import { COLORS } from "@/constants";

const { PAGE, HERO, RANK_PROGRESSION, BENEFITS, HOW_IT_WORKS, CTA } = APP_STRINGS.PARTY;

function RankNode({ letter, icon, tone }) {
  return (
    <div
      className="pf-rank-node"
      style={{ backgroundColor: tone.bg, borderColor: tone.border }}
    >
      {icon ? (
        <Icon name={icon} size={ICON_SIZES["2XL"]} color={tone.color} stroke={tone.color} />
      ) : (
        <span className="pf-rank-node__letter" style={{ color: tone.color }}>
          {letter}
        </span>
      )}
    </div>
  );
}

function ProcessStep({ step, index }) {
  return (
    <div className="pf-step">
      <div className={`pf-step__icon pf-step__icon--${step.tone}`}>
        <Icon name={step.icon} size={ICON_SIZES.XL} color={step.iconColor} stroke={step.iconColor} />
        <span className="pf-step__badge">{index + 1}</span>
      </div>
      <h4 className="pf-step__title">{step.title}</h4>
      <p className="pf-step__desc">{step.description}</p>
    </div>
  );
}

export default function PartyFormation() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [search, setSearch] = useState("");
  const [myParties, setMyParties] = useState([]);
  const [checkingParties, setCheckingParties] = useState(true);

  const currentUserId = user?.user_id || user?.id || getJwtUserId(token);

  useEffect(() => {
    let active = true;

    async function loadMyParty() {
      try {
        const res = await partyApi.getMyParties();
        if (!active) return;
        const list = res?.data?.parties ?? res?.parties ?? res?.data ?? [];
        const normalized = Array.isArray(list)
          ? list.map(normalizePartyRecord).filter(Boolean)
          : [];

        const firstParty = normalized[0];
        if (firstParty?.id && isPartyUuid(firstParty.id)) {
          const [detailRes, membersRes] = await Promise.allSettled([
            partyApi.getPartyById(firstParty.id),
            partyApi.getPartyMembers(firstParty.id),
          ]);
          if (!active) return;

          const detailNormalized =
            detailRes.status === "fulfilled" ? normalizePartyRecord(detailRes.value) : null;
          const mList =
            membersRes.status === "fulfilled"
              ? (membersRes.value?.data?.members ?? membersRes.value?.members ?? membersRes.value?.data ?? [])
              : [];

          const resolvedMembersCount =
            (Array.isArray(mList) && mList.length > 0 ? mList.length : 0) ||
            detailNormalized?.members ||
            firstParty.members ||
            0;

          const resolvedRoster =
            Array.isArray(mList) && mList.length > 0
              ? normalizePartyRecord({ ...firstParty, members: mList })?.roster || []
              : detailNormalized?.roster?.length
                ? detailNormalized.roster
                : firstParty.roster;

          const mergedFirst = {
            ...firstParty,
            ...(detailNormalized || {}),
            members: resolvedMembersCount,
            roster: resolvedRoster,
          };
          setMyParties([mergedFirst, ...normalized.slice(1)]);
        } else {
          setMyParties(normalized);
        }
      } catch {
        if (active) setMyParties([]);
      } finally {
        if (active) setCheckingParties(false);
      }
    }

    loadMyParty();
    return () => {
      active = false;
    };
  }, []);

  const primaryParty = myParties[0] || null;
  const primaryMemberCount = primaryParty?.members > 0 ? primaryParty.members : null;
  const primaryMemberLabel = primaryMemberCount
    ? `${primaryMemberCount} ${primaryMemberCount === 1 ? "member" : "members"}`
    : null;
  const isPrimaryLead = Boolean(
    primaryParty &&
      (!primaryParty.roster?.length ||
        primaryParty.roster.some(
          (m) => m.lead && currentUserId && String(m.user_id) === String(currentUserId),
        ) ||
        primaryParty.roster.some((m) => m.lead && !currentUserId)),
  );

  const handleOpenParty = (party) => {
    const idQuery = party?.id ? `?partyId=${encodeURIComponent(party.id)}` : "";
    navigate(isPrimaryLead ? `/party-formation/lead${idQuery}` : `/party-formation/member${idQuery}`);
  };

  const rankTones = {
    "rank": { color: COLORS.brandBlue, bg: "#eff6ff", border: "rgba(16, 60, 164, 0.19)" },
    "projects": { color: COLORS.green, bg: "#f0fdf4", border: "rgba(22, 163, 74, 0.19)" },
    "party": { color: "#7c3aed", bg: "#eef2ff", border: "rgba(124, 58, 237, 0.19)" },
    "next-rank": { color: "#ea580c", bg: "#fff7ed", border: "rgba(234, 88, 12, 0.19)" },
  };

  const benefitTones = [
    { bg: "#f3e8ff", color: "#9810fa" },
    { bg: "#dcfce7", color: COLORS.greenBright },
    { bg: "#ffedd4", color: "#f54900" },
    { bg: "#ffe2e2", color: "#e7000b" },
  ];

  const stepTones = [
    { tone: "purple", iconColor: "#9810fa" },
    { tone: "blue", iconColor: "#103ca4" },
    { tone: "green", iconColor: "#00a63e" },
    { tone: "orange", iconColor: "#f54900" },
    { tone: "purple", iconColor: "#9810fa" },
    { tone: "green", iconColor: "#00a63e" },
  ];

  const processSteps = HOW_IT_WORKS.STEPS.map((step, i) => ({ ...step, ...stepTones[i] }));

  return (
    <DashboardLayout
      searchPlaceholder={PAGE.SEARCH_PLACEHOLDER}
      searchValue={search}
      onSearchChange={(e) => setSearch(e?.target?.value ?? e)}
      onSearchSubmit={() => {
        const q = String(search || "").trim();
        navigate(q ? `/party-formation/join?search=${encodeURIComponent(q)}` : "/party-formation/join");
      }}
    >
      <ScrollArea>
        <div className="pf-page">
          {/* ---------- Page heading ---------- */}
          <div className="pf-page__head">
            <div className="pf-page__head-text">
              <h1 className="pf-page__title">{PAGE.TITLE}</h1>
              <p className="pf-page__subtitle">
                {PAGE.SUBTITLE_LINE1}
                <br />
                {PAGE.SUBTITLE_LINE2}
              </p>
            </div>
            <button
              type="button"
              className="pf-page__link"
              onClick={() => {
                document.getElementById("pf-how-it-works")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {PAGE.HOW_IT_WORKS_LINK}
            </button>
          </div>

          {/* ---------- Hero: current party OR create/join ---------- */}
          <section
            className="pf-hero"
            style={{ "--pf-hero-image": `url(${partyHero})` }}
            aria-label={HERO.HEADING}
          >
            {checkingParties ? (
              <div className="pf-hero__body" style={{ justifyContent: "center" }}>
                <Loader size={48} />
              </div>
            ) : primaryParty ? (
              <div className="pf-hero__body">
                <div className="pf-hero__copy">
                  <h2 className="pf-hero__heading">
                    {primaryParty.name}
                  </h2>
                  <p className="pf-hero__desc">
                    {primaryParty.about || HERO.DESCRIPTION}
                  </p>
                  <p className="pf-hero__tagline">
                    {[primaryParty.tag, primaryMemberLabel].filter(Boolean).join(" · ")}
                  </p>
                </div>

                <div className="pf-hero__actions">
                  <PrimaryButton
                    className="pf-hero__btn pf-hero__btn--primary"
                    icon={<Icon name="ArrowRight" size={ICON_SIZES.MD} color={COLORS.white} stroke={COLORS.white} />}
                    iconPosition="right"
                    onClick={() => handleOpenParty(primaryParty)}
                  >
                    <span className="pf-hero__btn-text">
                      <span className="pf-hero__btn-title">Manage Your Party</span>
                      <span className="pf-hero__btn-desc">Open your party dashboard, members, and quests.</span>
                    </span>
                  </PrimaryButton>
                  <SecondaryButton
                    className="pf-hero__btn pf-hero__btn--secondary"
                    icon={<Icon name="UserPlus" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
                    iconPosition="left"
                    onClick={() => navigate("/party-formation/join")}
                  >
                    <span className="pf-hero__btn-text">
                      <span className="pf-hero__btn-title">Explore Parties</span>
                      <span className="pf-hero__btn-desc">Browse available parties on TechGuild.</span>
                    </span>
                  </SecondaryButton>
                </div>
              </div>
            ) : (
              <div className="pf-hero__body">
                <div className="pf-hero__copy">
                  <h2 className="pf-hero__heading">
                    You are not part of
                    <br />
                    any party yet.
                  </h2>
                  <p className="pf-hero__desc">{HERO.DESCRIPTION}</p>
                  <p className="pf-hero__tagline">{HERO.TAGLINE}</p>
                </div>

                <div className="pf-hero__actions">
                  <PrimaryButton
                    className="pf-hero__btn pf-hero__btn--primary"
                    icon={<Icon name="Plus" size={ICON_SIZES.MD} color={COLORS.white} stroke={COLORS.white} />}
                    iconPosition="left"
                    onClick={() => navigate("/party-formation/create")}
                  >
                    <span className="pf-hero__btn-text">
                      <span className="pf-hero__btn-title">{HERO.CREATE.TITLE}</span>
                      <span className="pf-hero__btn-desc">{HERO.CREATE.DESCRIPTION}</span>
                    </span>
                  </PrimaryButton>
                  <SecondaryButton
                    className="pf-hero__btn pf-hero__btn--secondary"
                    icon={<Icon name="UserPlus" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
                    iconPosition="left"
                    onClick={() => navigate("/party-formation/join")}
                  >
                    <span className="pf-hero__btn-text">
                      <span className="pf-hero__btn-title">{HERO.JOIN.TITLE}</span>
                      <span className="pf-hero__btn-desc">{HERO.JOIN.DESCRIPTION}</span>
                    </span>
                  </SecondaryButton>
                </div>
              </div>
            )}
          </section>

          {/* ---------- Rank progression ---------- */}
          <Cards
            variant="base"
            className="pf-card pf-rank-card"
            radius="md"
            bg="rgba(255,255,255,0.6)"
            border="1px solid #e7edf8"
            padding="40px"
          >
            <h3 className="pf-card__title">{RANK_PROGRESSION.TITLE}</h3>

            <div className="pf-callout">
              <Icon name="CircleQuestionMark" size={ICON_SIZES.DEFAULT} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
              <div className="pf-callout__text">
                <p className="pf-callout__title">{RANK_PROGRESSION.NOTICE}</p>
                <p className="pf-callout__sub">{RANK_PROGRESSION.NOTICE_SUB}</p>
              </div>
            </div>

            <div className="pf-track">
              {RANK_PROGRESSION.STEPS.map((step, index) => (
                <React.Fragment key={step.key}>
                  {index > 0 && (
                    <div className="pf-track__connector" aria-hidden="true">
                      <span className="pf-track__line" />
                      <span className="pf-track__arrow">&rarr;</span>
                      <span className="pf-track__line" />
                    </div>
                  )}
                  <div className="pf-track__step">
                    <RankNode letter={step.letter} icon={step.icon} tone={rankTones[step.key]} />
                    <p className="pf-track__label">{step.label}</p>
                    <p className="pf-track__sub">{step.sub}</p>
                  </div>
                </React.Fragment>
              ))}
            </div>

            <div className="pf-callout pf-callout--muted">
              <Icon name="CircleQuestionMark" size={ICON_SIZES.MD} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />
              <div className="pf-callout__text">
                <p className="pf-callout__title pf-callout__title--sm">{RANK_PROGRESSION.IMPORTANT_LABEL}</p>
                <p className="pf-callout__sub">{RANK_PROGRESSION.IMPORTANT_TEXT}</p>
              </div>
            </div>
          </Cards>

          {/* ---------- Benefits ---------- */}
          <section className="pf-section">
            <h2 className="pf-section__title">{BENEFITS.TITLE}</h2>
            <div className="pf-benefits">
              {BENEFITS.ITEMS.map((item, index) => (
                <Cards
                  key={item.key}
                  variant="base"
                  className="pf-card pf-benefit"
                  radius="md"
                  bg="rgba(255,255,255,0.6)"
                  border="1px solid #e7edf8"
                  padding="28px"
                >
                  <span
                    className="pf-benefit__icon"
                    style={{ backgroundColor: benefitTones[index].bg }}
                  >
                    <Icon
                      name={item.icon}
                      size={ICON_SIZES["2XL"]}
                      color={benefitTones[index].color}
                      stroke={benefitTones[index].color}
                    />
                  </span>
                  <h3 className="pf-benefit__title">{item.title}</h3>
                  <p className="pf-benefit__desc">{item.description}</p>
                </Cards>
              ))}
            </div>
          </section>

          {/* ---------- How it works ---------- */}
          <Cards
            variant="base"
            id="pf-how-it-works"
            className="pf-card pf-process"
            radius="md"
            bg="rgba(255,255,255,0.6)"
            border="1px solid #e7edf8"
            padding="40px"
          >
            <h3 className="pf-card__title">{HOW_IT_WORKS.TITLE}</h3>
            <div className="pf-process__row">
              {processSteps.map((step, index) => (
                <React.Fragment key={step.key}>
                  {index > 0 && (
                    <span className="pf-process__arrow" aria-hidden="true">
                      &rarr;
                    </span>
                  )}
                  <ProcessStep step={step} index={index} />
                </React.Fragment>
              ))}
            </div>
          </Cards>

          {/* ---------- CTA ---------- */}
          <section className="pf-cta">
            <div className="pf-cta__left">
              <span className="pf-cta__icon">
                <Icon name="Shield" size={ICON_SIZES["4XL"]} color={COLORS.white} stroke={COLORS.white} />
              </span>
              <div className="pf-cta__copy">
                <h2 className="pf-cta__title">{CTA.TITLE}</h2>
                <p className="pf-cta__desc">{CTA.DESCRIPTION}</p>
              </div>
            </div>
            <PrimaryButton
              className="pf-cta__btn"
              text={primaryParty ? "Manage Your Party" : CTA.BUTTON}
              icon={<Icon name="ArrowRight" size={ICON_SIZES.SM} color={COLORS.brandBlue} stroke={COLORS.brandBlue} />}
              iconPosition="right"
              onClick={() => (primaryParty ? handleOpenParty(primaryParty) : navigate("/party-formation/create"))}
            />
          </section>
        </div>
      </ScrollArea>
    </DashboardLayout>
  );
}
